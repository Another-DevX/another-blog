export interface SyncState {
  timeIndex: number;
  timeValue?: number;
  cursorX: number | null;
  xRange: [number, number] | null;
  params: Record<string, number>;
}

const defaultState: SyncState = {
  timeIndex: 0,
  cursorX: null,
  xRange: null,
  params: {},
};

const storeMap = new Map<string, SyncState>();
const listenersMap = new Map<string, Set<() => void>>();

export function getSyncState(group: string): SyncState {
  if (!storeMap.has(group)) {
    storeMap.set(group, { ...defaultState, params: { ...defaultState.params } });
  }
  return storeMap.get(group)!;
}

export function setSyncState(group: string, patch: Partial<SyncState>): void {
  const current = getSyncState(group);
  const next: SyncState = {
    ...current,
    ...patch,
    params: patch.params ? { ...current.params, ...patch.params } : current.params,
  };
  storeMap.set(group, next);

  const listeners = listenersMap.get(group);
  if (listeners) {
    for (const l of listeners) {
      l();
    }
  }
}

export function subscribeSyncGroup(group: string, listener: () => void): () => void {
  if (!listenersMap.has(group)) {
    listenersMap.set(group, new Set());
  }
  const set = listenersMap.get(group)!;
  set.add(listener);

  return () => {
    set.delete(listener);
    if (set.size === 0) {
      listenersMap.delete(group);
    }
  };
}

export function resetSyncGroup(group: string): void {
  storeMap.set(group, { ...defaultState, params: { ...defaultState.params } });
  const listeners = listenersMap.get(group);
  if (listeners) {
    for (const l of listeners) {
      l();
    }
  }
}
