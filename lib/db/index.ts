// 저장소 진입점. 라우트와 오케스트레이터는 db()만 부릅니다 (서버 전용).
// Supabase 키(SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY)가 있으면 실제 DB, 없으면 서버 메모리.
import { memoryStore } from './memory';
import type { Store } from './store';
import { supabaseStore } from './supabase';

export type { Store, NewAlert, AlertPatch, CaseStatus, Referral } from './store';

let warned = false;

export function db(): Store {
  if (typeof window !== 'undefined') throw new Error('lib/db는 서버에서만 쓸 수 있습니다.');
  if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) return supabaseStore;
  if (!warned) {
    warned = true;
    console.warn('[lib/db] Supabase 키가 없어 서버 메모리 저장소를 씁니다 (재시작하면 사라짐).');
  }
  return memoryStore;
}
