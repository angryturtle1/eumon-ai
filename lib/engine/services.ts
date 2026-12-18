// 엔진이 서비스 목록을 읽는 단 하나의 통로.
// 지금은 B의 lib/services/index.ts가 없으므로 mock-services를 쓴다.
// B가 올리면 아래 import를 `import { listServices } from '../services';`로 바꾸고
// getEnabledServices 본문을 `return listServices();`로 바꾼다.
import type { ServiceDef } from './contract-types';
import { listMockServices } from './mock-services';

export function getEnabledServices(): ServiceDef[] {
  return listMockServices().filter((s) => s.enabled);
}
