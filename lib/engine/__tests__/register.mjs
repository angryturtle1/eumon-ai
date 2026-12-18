// node --test 전용 로더 등록. Next.js 스타일(확장자 없는 상대 import, JSON import)을
// 의존성 없이 Node 내장 타입 스트리핑으로 돌리기 위한 것. 앱 코드에는 영향 없음.
import { register } from 'node:module';
register('./hooks.mjs', import.meta.url);
// 테스트 중에는 사용량 로그 출력을 끈다 (기록은 유지)
process.env.LLM_USAGE_LOG ??= '0';
