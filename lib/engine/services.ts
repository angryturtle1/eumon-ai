// 엔진이 서비스 목록을 읽는 단 하나의 통로. B의 listServices()(enabled만, order순)를 그대로 쓴다.
import type { ServiceDef } from './contract-types';
import { listServices } from '../services/index';

export function getEnabledServices(): ServiceDef[] {
  return listServices().filter((s) => s.enabled);
}
