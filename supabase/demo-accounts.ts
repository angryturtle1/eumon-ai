// 역할별 데모 계정 3개(어르신/도움자/운영자)를 만듭니다. 모두 가상 인물입니다. 여러 번 실행해도 안전합니다.
// 실행: node --env-file=.env.local supabase/demo-accounts.ts <데모비밀번호>
// 비밀번호는 파일에 적지 않습니다. 팀에는 채팅으로만 공유하세요.
import { createClient } from '@supabase/supabase-js';

const url = process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const password = process.argv[2];

if (!url || !serviceKey) {
  console.error('SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY가 비어 있습니다. .env.local을 확인하세요.');
  process.exit(1);
}
if (!password || password.length < 8) {
  console.error('사용법: node --env-file=.env.local supabase/demo-accounts.ts <8자 이상 데모비밀번호>');
  process.exit(1);
}

// 서울 동작구 안의 가상 좌표
const DEMO = [
  { email: 'elder.demo@example.com', role: 'elder', name: '(가상) 김복순 어르신', lat: 37.5124, lng: 126.9393 },
  { email: 'helper.demo@example.com', role: 'helper', name: '(가상) 이도움 도움자', lat: 37.5089, lng: 126.9631 },
  { email: 'operator.demo@example.com', role: 'operator', name: '(가상) 박운영 운영자', lat: null, lng: null },
] as const;

const db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

async function findUserId(email: string): Promise<string | null> {
  const { data, error } = await db.auth.admin.listUsers({ page: 1, perPage: 200 });
  if (error) throw error;
  return data.users.find((u) => u.email === email)?.id ?? null;
}

for (const acc of DEMO) {
  let id = await findUserId(acc.email);
  if (id) {
    const { error } = await db.auth.admin.updateUserById(id, { password });
    if (error) throw error;
  } else {
    const { data, error } = await db.auth.admin.createUser({ email: acc.email, password, email_confirm: true });
    if (error) throw error;
    id = data.user.id;
  }

  const { error: profileError } = await db
    .from('profiles')
    .upsert({ id, role: acc.role, name: acc.name, lat: acc.lat, lng: acc.lng });
  if (profileError) throw profileError;

  if (acc.role === 'helper') {
    const { error: helperError } = await db.from('helpers').upsert({
      id: 'demo-helper-account',
      profile_id: id,
      kind: 'digital',
      verified: true,
      lat: acc.lat,
      lng: acc.lng,
      available_times: ['평일 오후'],
    });
    if (helperError) throw helperError;
  }

  console.log(`ok  ${acc.role.padEnd(8)} ${acc.email}`);
}
