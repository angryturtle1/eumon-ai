-- 이음ON 스키마 (docs/02-contract.md 4절 기준). D 관리.
-- Supabase 대시보드 > SQL Editor에 통째로 붙여 넣고 실행하면 됩니다. 여러 번 실행해도 안전합니다.
-- 음성 원본 저장 컬럼은 없습니다 (turns.text는 STT 텍스트만).
-- 근거 발화는 alerts.evidence_enc에만 암호화해 두고 expires_at(생성 + 30일) 뒤 삭제합니다.
-- 서버(API 라우트)는 service role 키로 접근하므로 RLS를 우회합니다. 아래 정책은 로그인한 사용자가 직접 읽을 때 적용됩니다.

create extension if not exists pgcrypto;

-- ---------- 사람 ----------
create table if not exists profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  role         text not null check (role in ('elder', 'helper', 'operator')),
  display_name text not null
);

-- 협력 복지관이 발급하는 데모 초대코드. elder_id는 코드를 쓴 어르신 계정
create table if not exists invite_codes (
  code     text primary key,
  elder_id uuid references profiles (id) on delete set null,
  used_at  timestamptz
);

-- ---------- 대화 ----------
create table if not exists conversations (
  id                 uuid primary key default gen_random_uuid(),
  elder_id           uuid not null references profiles (id) on delete cascade,
  created_at         timestamptz not null default now(),
  ended_at           timestamptz,
  consent_processing boolean not null,
  consent_share      boolean not null,
  clarify_count      integer not null default 0,
  status             text not null default 'active'
                     check (status in ('active', 'analyzed', 'waiting_match', 'pending_review',
                                       'matched', 'linked', 'done', 'blocked')),
  risk_level         text check (risk_level in ('low', 'mid', 'high', 'block')),
  rule_hit           boolean not null default false,
  llm_risk           text check (llm_risk in ('low', 'mid', 'high', 'block')),
  services           text[] not null default '{}',
  needs_expert       boolean not null default false,
  need_summary       text,
  reason             text,
  evidence_enc       text,                 -- 근거 발화(mid 이상) 암호문. 경보가 없어도 저장 (절대 규칙 3)
  evidence_expires_at timestamptz,         -- 저장 + 30일. 지나면 purge_expired_alerts()가 비움
  -- 동의 2종이 모두 있어야 대화를 시작할 수 있음
  constraint conversations_consents check (consent_processing and consent_share)
);
create index if not exists conversations_elder_idx on conversations (elder_id, created_at desc);
create index if not exists conversations_status_idx on conversations (status);

create table if not exists turns (
  id              uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references conversations (id) on delete cascade,
  role            text not null check (role in ('elder', 'ai')),
  text            text not null,
  created_at      timestamptz not null default clock_timestamp()
);
create index if not exists turns_conversation_idx on turns (conversation_id, created_at);

-- 서비스별 처리 결과. payload에 ServiceOutcome 전체(topicCards/services/notice 등)를 넣음
create table if not exists outcomes (
  id              uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references conversations (id) on delete cascade,
  service_id      text not null check (service_id in ('companion', 'welfare_guide', 'digital', 'escort')),
  mode            text not null check (mode in ('instant', 'async')),
  status          text not null check (status in ('answered', 'waiting_match', 'matched', 'done')),
  helper_id       uuid references profiles (id) on delete set null,   -- 수락한 도움자 (내부용, CaseCard에는 안 나감)
  payload         jsonb not null
);
create index if not exists outcomes_conversation_idx on outcomes (conversation_id);
create index if not exists outcomes_status_idx on outcomes (status);

-- ---------- 경보 / 연계 / 기록 ----------
create table if not exists alerts (
  id              uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references conversations (id) on delete cascade,
  risk_level      text not null check (risk_level in ('low', 'mid', 'high', 'block')),
  reason_kind     text not null check (reason_kind in ('risk', 'expert', 'crisis')),
  evidence_enc    text not null,                                -- lib/db/crypto.ts로 암호화한 근거 발화(JSON 배열)
  status          text not null default 'open' check (status in ('open', 'linked', 'dismissed', 'watching')),
  action          text check (action in ('link', 'false_positive', 'watch')),
  created_at      timestamptz not null default now(),
  resolved_at     timestamptz,
  expires_at      timestamptz not null default (now() + interval '30 days')
);
create index if not exists alerts_status_idx on alerts (status, created_at desc);
create index if not exists alerts_conversation_idx on alerts (conversation_id);
create index if not exists alerts_expires_idx on alerts (expires_at);

create table if not exists referrals (
  id               uuid primary key default gen_random_uuid(),
  conversation_id  uuid not null references conversations (id) on delete cascade,
  agency           text not null,                               -- 데모 문자열 (예: 정신건강복지센터)
  summary_title    text not null,
  summary_markdown text not null,
  generated_at     timestamptz not null default now(),
  delivered_at     timestamptz not null default now()
);
create index if not exists referrals_conversation_idx on referrals (conversation_id);

create table if not exists action_logs (
  id         uuid primary key default gen_random_uuid(),
  actor_id   uuid references profiles (id) on delete set null,
  action     text not null,
  target_id  uuid,
  created_at timestamptz not null default now()
);

-- ---------- 공공데이터 (B의 data/seed.sql로 채움) ----------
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

-- 만료된 근거 발화 삭제 (경보 행 삭제 + 대화의 근거 발화 비움) (lib/db/alerts.ts의 purgeExpiredEvidence가 호출, 수동 실행도 가능)
create or replace function public.purge_expired_alerts()
returns integer
language sql
security definer
set search_path = public
as $$
  with c as (
    update conversations set evidence_enc = null, evidence_expires_at = null
    where evidence_expires_at < now() returning 1
  ), d as (delete from alerts where expires_at < now() returning 1)
  select ((select count(*) from d) + (select count(*) from c))::integer
$$;

-- ---------- 행 수준 보안 (최소) ----------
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
alter table invite_codes     enable row level security;
alter table conversations    enable row level security;
alter table turns            enable row level security;
alter table outcomes         enable row level security;
alter table alerts           enable row level security;
alter table referrals        enable row level security;
alter table action_logs      enable row level security;
alter table welfare_services enable row level security;

-- profiles: 본인 것, 운영자는 전체
drop policy if exists profiles_select on profiles;
create policy profiles_select on profiles for select to authenticated
  using (id = auth.uid() or app_role() = 'operator');

-- invite_codes: 정책 없음 = 서버(service role)만 접근

-- conversations / turns: 어르신은 자기 대화만, 운영자는 경보가 붙은 대화만
drop policy if exists conversations_select on conversations;
create policy conversations_select on conversations for select to authenticated
  using (
    elder_id = auth.uid()
    or (app_role() = 'operator' and exists (select 1 from alerts a where a.conversation_id = conversations.id))
  );

drop policy if exists turns_select on turns;
create policy turns_select on turns for select to authenticated
  using (exists (
    select 1 from conversations c
    where c.id = turns.conversation_id
      and (c.elder_id = auth.uid()
           or (app_role() = 'operator' and exists (select 1 from alerts a where a.conversation_id = c.id)))
  ));

-- outcomes: 어르신은 자기 것, 도움자는 대기 중이거나 맡은 건, 운영자는 전체
-- (도움자 화면은 /api/helper/cases가 CaseCard 필드만 골라 내보냄. 이름·연락처는 어디에도 없음)
drop policy if exists outcomes_select on outcomes;
create policy outcomes_select on outcomes for select to authenticated
  using (
    app_role() = 'operator'
    or exists (select 1 from conversations c where c.id = outcomes.conversation_id and c.elder_id = auth.uid())
    or (app_role() = 'helper' and (outcomes.status = 'waiting_match' or outcomes.helper_id = auth.uid()))
  );

-- alerts / referrals: 운영자만
drop policy if exists alerts_select on alerts;
create policy alerts_select on alerts for select to authenticated using (app_role() = 'operator');
drop policy if exists alerts_update on alerts;
create policy alerts_update on alerts for update to authenticated
  using (app_role() = 'operator') with check (app_role() = 'operator');

drop policy if exists referrals_select on referrals;
create policy referrals_select on referrals for select to authenticated using (app_role() = 'operator');

-- action_logs: 운영자만 조회, 기록은 본인 이름으로만
drop policy if exists action_logs_select on action_logs;
create policy action_logs_select on action_logs for select to authenticated using (app_role() = 'operator');
drop policy if exists action_logs_insert on action_logs;
create policy action_logs_insert on action_logs for insert to authenticated
  with check (app_role() in ('operator', 'helper') and actor_id = auth.uid());

-- 공공데이터: 누구나 조회
drop policy if exists welfare_select on welfare_services;
create policy welfare_select on welfare_services for select to anon, authenticated using (true);
