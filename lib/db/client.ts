// Supabase 연결은 이 파일 한 곳에서만 만듭니다. 서버(API 라우트, 서버 컴포넌트) 전용입니다.
// 키는 .env.local의 SUPABASE_URL / SUPABASE_ANON_KEY / SUPABASE_SERVICE_ROLE_KEY를 씁니다.
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

function requireEnv(name: 'SUPABASE_URL' | 'SUPABASE_ANON_KEY' | 'SUPABASE_SERVICE_ROLE_KEY'): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name}가 비어 있습니다. .env.local을 확인하세요 (.env.example 참고).`);
  return value;
}

function assertServer() {
  if (typeof window !== 'undefined') {
    throw new Error('lib/db/client.ts는 서버에서만 쓸 수 있습니다. 화면에서는 /api/* 를 호출하세요.');
  }
}

let adminClient: SupabaseClient | null = null;

/**
 * service role 클라이언트. RLS를 우회하므로 오케스트레이터(/api/conversations), 경보 API, 시드 스크립트에서만 씁니다.
 * 절대 브라우저로 보내지 마세요.
 */
export function getAdminDb(): SupabaseClient {
  assertServer();
  if (!adminClient) {
    adminClient = createClient(requireEnv('SUPABASE_URL'), requireEnv('SUPABASE_SERVICE_ROLE_KEY'), {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return adminClient;
}

/**
 * 로그인한 사용자 권한으로 접근하는 클라이언트 (쿠키 세션 사용, RLS 적용).
 * 역할별 데모 계정으로 "자기 것만 보이는지" 확인할 때 씁니다.
 */
export async function getUserDb(): Promise<SupabaseClient> {
  assertServer();
  const cookieStore = await cookies();
  return createServerClient(requireEnv('SUPABASE_URL'), requireEnv('SUPABASE_ANON_KEY'), {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (toSet) => {
        try {
          toSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // 서버 컴포넌트에서는 쿠키를 쓸 수 없습니다. 라우트 핸들러/서버 액션에서 갱신됩니다.
        }
      },
    },
  });
}
