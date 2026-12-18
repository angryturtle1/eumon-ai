// Supabase 연결과 스키마가 제대로 들어갔는지 확인합니다. 데이터를 바꾸지 않습니다.
// 실행: node --env-file=.env.local supabase/check-db.ts
import { createClient } from '@supabase/supabase-js';

const url = process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const anonKey = process.env.SUPABASE_ANON_KEY;

if (!url || !serviceKey || !anonKey) {
  console.error('SUPABASE_URL / SUPABASE_ANON_KEY / SUPABASE_SERVICE_ROLE_KEY 중 비어 있는 값이 있습니다. .env.local을 확인하세요.');
  process.exit(1);
}

const TABLES = ['profiles', 'invite_codes', 'conversations', 'turns', 'outcomes', 'alerts', 'referrals', 'action_logs', 'welfare_services'];

const admin = createClient(url, serviceKey, { auth: { persistSession: false } });
const anon = createClient(url, anonKey, { auth: { persistSession: false } });

let failed = false;
console.log('테이블 (service role):');
for (const table of TABLES) {
  const { count, error } = await admin.from(table).select('*', { count: 'exact', head: true });
  if (error) {
    failed = true;
    console.log(`  x ${table}: ${error.message}`);
  } else {
    console.log(`  ok ${table}: ${count}행`);
  }
}

// 로그인하지 않은 사용자는 RLS 때문에 대화/경보가 0건으로 보여야 합니다.
console.log('RLS (anon, 0건이어야 정상):');
for (const table of ['conversations', 'turns', 'alerts', 'profiles', 'invite_codes']) {
  const { data, error } = await anon.from(table).select('id').limit(1);
  if (error) {
    console.log(`  ok ${table}: 접근 거부 (${error.message})`);
  } else if (data.length > 0) {
    failed = true;
    console.log(`  x ${table}: 로그인 없이 ${data.length}건이 보입니다. RLS를 확인하세요.`);
  } else {
    console.log(`  ok ${table}: 0건`);
  }
}

process.exit(failed ? 1 : 0);
