// B의 listServices()가 올라오기 전까지 쓰는 대체 서비스 목록.
// 내용은 tasks/services/0N-*.md 정의를 따른다. companion만 enabled.
import type { ServiceDef } from './contract-types';

export const MOCK_SERVICES: ServiceDef[] = [
  {
    id: 'companion',
    label: '말동무',
    mode: 'async',
    enabled: true,
    order: 1,
    detectHint:
      '혼자 있어 말할 사람이 없다, 외롭다, 하루 종일 대화할 사람이 없다는 이야기를 하거나 말벗을 원하는 대화. 대화 자체가 필요한 경우.',
    minRisk: 'mid',
  },
];

export function listMockServices(): ServiceDef[] {
  return MOCK_SERVICES.filter((s) => s.enabled).sort((a, b) => a.order - b.order);
}
