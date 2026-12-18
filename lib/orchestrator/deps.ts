// 오케스트레이터가 부르는 A/B 함수의 유일한 연결 지점 (docs/02 2절).
// 지금은 A(lib/engine)·B(lib/services)가 main에 없어서 임시 대역(standin.ts)을 씁니다.
// 실제 모듈이 들어오면 아래 두 줄을 다음으로 바꾸면 됩니다 (USE_MOCK 전환은 각 모듈이 처리):
//   export { chatTurn, analyzeConversation, summarize } from '@/lib/engine';
//   export { listServices, handleService } from '@/lib/services';
export { chatTurn, analyzeConversation, summarize } from './standin';
export { listServices, handleService } from './standin';
