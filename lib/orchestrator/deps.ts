// 오케스트레이터가 부르는 A/B 함수의 유일한 연결 지점 (docs/02 2절).
// A(엔진): USE_MOCK=1이면 A의 mock.ts, 아니면 실제 LLM (전환은 A가 처리)
// B(서비스): lib/services 연결됨. 켜고 끄기는 B의 registry(enabled)가 정함
export { chatTurn, analyzeConversation, summarize, runWithConversation } from '@/lib/engine';
export { listServices, handleService } from '@/lib/services';
