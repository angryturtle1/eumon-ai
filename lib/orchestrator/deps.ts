// 오케스트레이터가 부르는 A/B 함수의 유일한 연결 지점 (docs/02 2절).
// A(엔진): 실제 모듈 연결. USE_MOCK=1이면 A의 mock.ts, 아니면 실제 LLM (전환은 A가 처리)
// B(서비스): lib/services가 main에 오기 전까지 임시 대역(standin.ts). 오면 아래 한 줄을 다음으로 교체:
//   export { listServices, handleService } from '@/lib/services';
export { chatTurn, analyzeConversation, summarize, runWithConversation } from '@/lib/engine';
export { listServices, handleService } from './standin';
