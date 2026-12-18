// 역할별 데모 계정 3개(어르신/도움자/운영자) + 협력 복지관 데모 초대코드 3개를 만듭니다.
// 모두 가상 인물입니다. 여러 번 실행해도 안전합니다.
// 실행: node --env-file=.env.local supabase/demo-accounts.ts <데모비밀번호>
// 비밀번호는 파일에 적지 않습니다. 팀에는 채팅으로만 공유하세요.
//
// 초대코드 3개는 가상 어르신 3명에 하나씩 묶입니다 (D1/D2/D3 시연을 서로 다른 사람으로 보이게).
// 로그인 계정은 첫 번째 어르신만 비밀번호가 있고, 나머지 두 명은 초대코드로만 들어옵니다.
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

type Account = { email: string; role: 'elder' | 'helper' | 'operator'; displayName: string; login: boolean; code?: string };

const ACCOUNTS: Account[] = [
  { email: 'elder.demo@example.com', role: 'elder', displayName: '(가상) 김복순 어르신', login: true, code: 'EUMON-1001' },
  { email: 'elder2.demo@example.com', role: 'elder', displayName: '(가상) 박말순 어르신', login: false, code: 'EUMON-1002' },
  { email: 'elder3.demo@example.com', role: 'elder', displayName: '(가상) 최영호 어르신', login: false, code: 'EUMON-1003' },
  { email: 'helper.demo@example.com', role: 'helper', displayName: '(가상) 이도움 도움자', login: true },
  { email: 'operator.demo@example.com', role: 'operator', displayName: '(가상) 정운영 운영자', login: true },
];

const db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

const { data: list, error: listError } = await db.auth.admin.listUsers({ page: 1, perPage: 200 });
if (listError) throw listError;

for (const acc of ACCOUNTS) {
  let id = list.users.find((u) => u.email === acc.email)?.id ?? null;
  const attrs = acc.login ? { password } : {};
  if (id) {
    if (acc.login) {
      const { error } = await db.auth.admin.updateUserById(id, attrs);
      if (error) throw error;
    }
  } else {
    const { data, error } = await db.auth.admin.createUser({ email: acc.email, email_confirm: true, ...attrs });
    if (error) throw error;
    id = data.user.id;
  }

  const { error: profileError } = await db
    .from('profiles')
    .upsert({ id, role: acc.role, display_name: acc.displayName });
  if (profileError) throw profileError;

  if (acc.code) {
    // 시연 반복을 위해 used_at은 매번 비웁니다
    const { error: codeError } = await db
      .from('invite_codes')
      .upsert({ code: acc.code, elder_id: id, used_at: null });
    if (codeError) throw codeError;
  }

  console.log(`ok  ${acc.role.padEnd(8)} ${acc.email}${acc.code ? `  초대코드 ${acc.code}` : ''}`);
}
