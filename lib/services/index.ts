import type { HandleInput, ServiceDef, ServiceOutcome } from '@/lib/types';
import { SERVICES } from './registry';
import { mockHandle } from './mock';

export function listServices(): ServiceDef[] {
  return SERVICES.filter((s) => s.enabled).sort((a, b) => a.order - b.order);
}

export async function handleService(input: HandleInput): Promise<ServiceOutcome> {
  // welfare_guide는 LLM·외부 호출이 없어 mock에서도 실제 검색을 쓴다 (mockHandle은 말동무 응답)
  if (process.env.USE_MOCK === '1' && input.serviceId !== 'welfare_guide') return mockHandle(input);

  switch (input.serviceId) {
    case 'companion':
      return (await import('./companion/handler')).handle(input);
    case 'welfare_guide':
      return (await import('./welfare_guide/handler')).handle(input);
    default:
      return mockHandle(input);
  }
}