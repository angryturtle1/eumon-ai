import type { ServiceDef } from '@/lib/types';

// 서비스 추가·활성화는 B만 수정. 완성 기준 통과 전 enabled:true 금지.
export const SERVICES: ServiceDef[] = [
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
  {
    id: 'welfare_guide',
    label: '공식 복지서비스 안내',
    mode: 'instant',
    enabled: false,
    order: 2,
    detectHint:
      '기초연금, 돌봄, 식사 지원, 생활비 같은 지원 제도를 궁금해하거나 끼니·생활이 어렵다는 이야기를 하는 대화. 받을 수 있는 공식 제도를 알려 줄 수 있는 경우.',
    minRisk: 'mid',
  },
  {
    id: 'digital',
    label: '디지털 도움',
    mode: 'async',
    enabled: false,
    order: 3,
    detectHint:
      '휴대폰, 키오스크, 앱 사용이 어렵다, 인증이나 예약이 막힌다는 이야기를 하는 대화. 사람이 옆에서 알려 주면 해결되는 경우.',
    minRisk: 'mid',
  },
  {
    id: 'escort',
    label: '병원동행',
    mode: 'async',
    enabled: false,
    order: 4,
    detectHint:
      '병원에 혼자 가기 어렵다, 진료나 검사에 같이 가 줄 사람이 필요하다는 이야기를 하는 대화.',
    minRisk: 'high',
  },
];