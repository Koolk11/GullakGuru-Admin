const ensureGlobalCacheStore = () => {
  const globalRef = globalThis;
  if (!globalRef.__ggRequestCacheStore) {
    globalRef.__ggRequestCacheStore = new Map();
  }
  return globalRef.__ggRequestCacheStore;
};

const getCacheMap = (namespace) => {
  const store = ensureGlobalCacheStore();
  if (!store.has(namespace)) {
    store.set(namespace, new Map());
  }
  return store.get(namespace);
};

export const getOrSetTtlCache = async ({ namespace, key, ttlMs, producer }) => {
  const safeNamespace = String(namespace || '').trim();
  const safeKey = String(key || '').trim();
  const safeTtlMs = Number.isFinite(Number(ttlMs)) ? Math.max(0, Number(ttlMs)) : 0;

  if (!safeNamespace || !safeKey || safeTtlMs <= 0 || typeof producer !== 'function') {
    const value = await producer();
    return { value, hit: false };
  }

  const cache = getCacheMap(safeNamespace);
  const now = Date.now();
  const current = cache.get(safeKey);

  if (current?.value && current.expiresAt > now) {
    return { value: current.value, hit: true };
  }

  if (current?.pendingPromise) {
    const sharedValue = await current.pendingPromise;
    return { value: sharedValue, hit: true };
  }

  const pendingPromise = Promise.resolve().then(producer);
  cache.set(safeKey, {
    value: current?.value || null,
    expiresAt: current?.expiresAt || 0,
    pendingPromise
  });

  try {
    const nextValue = await pendingPromise;
    cache.set(safeKey, {
      value: nextValue,
      expiresAt: Date.now() + safeTtlMs,
      pendingPromise: null
    });
    return { value: nextValue, hit: false };
  } catch (error) {
    cache.delete(safeKey);
    throw error;
  }
};
