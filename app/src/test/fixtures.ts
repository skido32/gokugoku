import type { Dashboard, DashboardChild, Feeding, FeedingResult } from '@/lib/api';

// ホームのテスト用の、ダッシュボードの応答
export const ME = { id: 'u1', name: 'ママ' };

export function child(overrides: Partial<DashboardChild> & Pick<DashboardChild, 'id' | 'name'>): DashboardChild {
  return {
    birthday: null,
    color: 'blue',
    position: 0,
    default_feeding_kind: 'formula',
    last_feeding: null,
    amount_suggestions: {},
    ...overrides,
  };
}

export const AO = child({ id: 'c-ao', name: 'あお', color: 'blue', position: 0 });
export const MOMO = child({ id: 'c-momo', name: 'もも', color: 'pink', position: 1, default_feeding_kind: 'mixed' });

export function feeding(overrides: Partial<Feeding> & Pick<Feeding, 'id' | 'child_id' | 'fed_at'>): Feeding {
  return {
    operation_id: `op-${overrides.id}`,
    kind: 'formula',
    amount_ml: null,
    deleted: false,
    recorded_by: { id: 'u2', name: 'パパ' },
    ...overrides,
  };
}

export function dashboard(overrides: Partial<Dashboard> = {}): Dashboard {
  return { server_time: '2026-11-30T10:00:00Z', children: [AO, MOMO], recent_feedings: [], cursor: null, ...overrides };
}

export function feedingResult(operationId: string, feedings: Feeding[], warnings: FeedingResult['warnings'] = []): FeedingResult {
  return { operation_id: operationId, feedings, warnings };
}
