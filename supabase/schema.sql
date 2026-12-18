-- 이음ON 스키마 (docs/02-contract.md 3절 기준). D 관리.
-- Supabase 대시보드 > SQL Editor에 통째로 붙여 넣고 실행하면 됩니다. 여러 번 실행해도 안전합니다.
-- 음성 원본 저장 컬럼은 없습니다. 근거 발화는 alerts.evidence_enc에만 암호화해 두고 30일 뒤 만료합니다.
-- 서버(API 라우트)는 service role 키로 접근하므로 RLS를 우회합니다. 아래 정책은 로그인한 사용자가 직접 읽을 때 적용됩니다.

create extension if not exists pgcrypto;

-- ---------- 사람 ----------
create table if not exists profiles (
  id    uuid primary key references auth.users (id) on delete cascade,
  role  text not null check (role in ('elder', 'helper', 'operator')),
  name  text not null,
  lat   double precision,
  lng   double precision
);

create table if not exists helpers (
  id              text primary key default gen_random_uuid()::text,  -- data/helpers.mock.json의 id를 그대로 넣을 수 있게 text
  profile_id      uuid references profiles (id) on delete set null,  -- 가상 도움자는 계정 없이 null
  kind            text not null check (kind in ('companion', 'digital', 'escort')),
  verified        boolean not null default false,
  lat             double precision not null,
  lng             double precision not null,
  available_times jsonb not null default '[]'::jsonb
);

-- ---------- 공공데이터 (B의 data/ JSON 시드) ----------
create table if not exists welfare_services (
  id          text primary key,
  name        text not null,
  provider    text not null,
  target      text not null,
  eligibility text not null,
  contact     text not null,
  region      text not null,
  url         text,
  tags        text[] not null default '{}'
);

create table if not exists facilities (
  id         text primary key,
  name       text not null,
  type       text not null check (type in ('welfare_center', 'senior_center', 'community_center', 'library', 'meal_site')),
  address    text not null,
  lat        double precision not null,
  lng        double precision not null,
  phone      text,
  open_hours text
);

-- ---------- 요청 / 경보 / 매칭 ----------
create table if not exists requests (
  id           uuid primary key default gen_random_uuid(),
  elder_id     uuid not null references profiles (id) on delete cascade,
  created_at   timestamptz not null default now(),
  request_type text not null check (request_type in ('info', 'companion', 'digital', 'hospital', 'other')),
  risk_level   text not null check (risk_level in ('low', 'mid', 'high', 'block')),
  rule_hit     boolean not null default false,
  llm_risk     text not null check (llm_risk in ('low', 'mid', 'high', 'block')),
  task_card    jsonb not null,
  reply        text not null default '',
  status       text not null default 'new'
               check (status in ('new', 'answered', 'pending_review', 'matched', 'done', 'blocked')),
  points       integer
);
create index if not exists requests_elder_idx on requests (elder_id, created_at desc);

create table if not exists alerts (
  id           uuid primary key default gen_random_uuid(),
  request_id   uuid not null references requests (id) on delete cascade,
  risk_level   text not null check (risk_level in ('high', 'block')),
  evidence_enc text not null,                                   -- lib/db/crypto.ts로 암호화한 근거 발화
  status       text not null default 'open' check (status in ('open', 'linked', 'dismissed', 'watching')),
  action       text check (action in ('link', 'false_positive', 'watch')),
  created_at   timestamptz not null default now(),
  resolved_at  timestamptz,
  expires_at   timestamptz not null default (now() + interval '30 days')
);
create index if not exists alerts_status_idx on alerts (status, created_at desc);

create table if not exists matches (
  id           uuid primary key default gen_random_uuid(),
  request_id   uuid not null references requests (id) on delete cascade,
  helper_id    text not null references helpers (id),
  facility_id  text references facilities (id),
  score        double precision,
  started_at   timestamptz,
  completed_at timestamptz
);

create table if not exists action_logs (
  id         uuid primary key default gen_random_uuid(),
  actor_id   uuid references profiles (id) on delete set null,
  action     text not null,
  target_id  uuid,
  created_at timestamptz not null default now()
);

-- ---------- 행 수준 보안 ----------
-- 로그인한 사용자의 역할. security definer라 profiles RLS에 걸려 재귀하지 않습니다.
create or replace function public.app_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid()
$$;

alter table profiles         enable row level security;
alter table helpers          enable row level security;
alter table welfare_services enable row level security;
alter table facilities       enable row level security;
alter table requests         enable row level security;
alter table alerts           enable row level security;
alter table matches          enable row level security;
alter table action_logs      enable row level security;

-- profiles: 본인 것, 운영자는 전체
drop policy if exists profiles_select on profiles;
create policy profiles_select on profiles for select to authenticated
  using (id = auth.uid() or app_role() = 'operator');

-- helpers: 로그인 사용자는 조회 가능 (매칭 결과에 이름/종류 표시)
drop policy if exists helpers_select on helpers;
create policy helpers_select on helpers for select to authenticated using (true);

-- 공공데이터: 누구나 조회
drop policy if exists welfare_select on welfare_services;
create policy welfare_select on welfare_services for select to anon, authenticated using (true);
drop policy if exists facilities_select on facilities;
create policy facilities_select on facilities for select to anon, authenticated using (true);

-- requests: 어르신은 자기 요청만, 도움자는 맡은 요청만, 운영자는 경보가 붙은 검토 대상만
drop policy if exists requests_select on requests;
create policy requests_select on requests for select to authenticated
  using (
    elder_id = auth.uid()
    or exists (
      select 1 from matches m join helpers h on h.id = m.helper_id
      where m.request_id = requests.id and h.profile_id = auth.uid()
    )
    or (app_role() = 'operator' and exists (select 1 from alerts a where a.request_id = requests.id))
  );

-- alerts: 운영자만 조회/조치
drop policy if exists alerts_select on alerts;
create policy alerts_select on alerts for select to authenticated using (app_role() = 'operator');
drop policy if exists alerts_update on alerts;
create policy alerts_update on alerts for update to authenticated
  using (app_role() = 'operator') with check (app_role() = 'operator');

-- matches: 맡은 도움자, 요청한 어르신, 운영자
drop policy if exists matches_select on matches;
create policy matches_select on matches for select to authenticated
  using (
    app_role() = 'operator'
    or exists (select 1 from helpers h where h.id = matches.helper_id and h.profile_id = auth.uid())
    or exists (select 1 from requests r where r.id = matches.request_id and r.elder_id = auth.uid())
  );

-- action_logs: 운영자만, 기록은 본인 이름으로만
drop policy if exists action_logs_select on action_logs;
create policy action_logs_select on action_logs for select to authenticated using (app_role() = 'operator');
drop policy if exists action_logs_insert on action_logs;
create policy action_logs_insert on action_logs for insert to authenticated
  with check (app_role() = 'operator' and actor_id = auth.uid());
