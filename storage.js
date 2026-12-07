function createStorageAdapter(getStorage, onUnavailable) {
  const fallback = new Map();

  function get(key) {
    try {
      const value = getStorage().getItem(key);
      if (value !== null) {
        fallback.delete(key);
        return value;
      }
      return fallback.get(key) ?? null;
    } catch {
      onUnavailable();
      return fallback.get(key) ?? null;
    }
  }

  function set(key, value) {
    const text = String(value);
    try {
      getStorage().setItem(key, text);
      fallback.delete(key);
    } catch {
      onUnavailable();
      fallback.set(key, text);
    }
  }

  function remove(key) {
    try {
      getStorage().removeItem(key);
      fallback.delete(key);
    } catch {
      onUnavailable();
      fallback.delete(key);
    }
  }

  return Object.freeze({ get, set, remove });
}

const storageApi = { createStorageAdapter };

if (typeof module !== "undefined" && module.exports) {
  module.exports = storageApi;
} else {
  window.YatzyStorage = storageApi;
}
