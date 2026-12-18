// 근거 발화 암호화 (AES-256-GCM). 키는 .env.local의 EVIDENCE_ENC_KEY 한 곳.
// 저장 형식: "v1:<iv base64>:<tag base64>:<암호문 base64>". 평문은 근거 발화 배열의 JSON.
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';

const DEV_KEY = 'eumon-dev-only-key-do-not-use-in-prod';

function key(): Buffer {
  const raw = process.env.EVIDENCE_ENC_KEY;
  if (!raw) {
    if (process.env.NODE_ENV === 'production' && process.env.SUPABASE_URL) {
      throw new Error('EVIDENCE_ENC_KEY가 비어 있습니다. 근거 발화를 평문으로 저장할 수 없습니다.');
    }
    return createHash('sha256').update(DEV_KEY).digest();
  }
  // 어떤 길이의 문자열이든 32바이트 키로 맞춤
  return createHash('sha256').update(raw).digest();
}

export function encryptEvidence(evidence: string[]): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key(), iv);
  const ct = Buffer.concat([cipher.update(JSON.stringify(evidence), 'utf8'), cipher.final()]);
  return ['v1', iv.toString('base64'), cipher.getAuthTag().toString('base64'), ct.toString('base64')].join(':');
}

export function decryptEvidence(enc: string): string[] {
  const [v, iv, tag, ct] = enc.split(':');
  if (v !== 'v1' || !iv || !tag || !ct) throw new Error('근거 발화 암호문 형식이 올바르지 않습니다.');
  const decipher = createDecipheriv('aes-256-gcm', key(), Buffer.from(iv, 'base64'));
  decipher.setAuthTag(Buffer.from(tag, 'base64'));
  const pt = Buffer.concat([decipher.update(Buffer.from(ct, 'base64')), decipher.final()]).toString('utf8');
  const parsed: unknown = JSON.parse(pt);
  return Array.isArray(parsed) ? parsed.map(String) : [];
}
