
export interface StorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const browserStorage: StorageAdapter = {
  getItem: (key) => window.localStorage.getItem(key),
  setItem: (key, value) => window.localStorage.setItem(key, value),
  removeItem: (key) => window.localStorage.removeItem(key),
};

export function saveData<T>(
  key: string,
  data: T,
  storage: StorageAdapter = browserStorage
): void {
  const serializedData = JSON.stringify(data);
  storage.setItem(key, serializedData);
}

export function loadData<T>(
  key: string,
  fallback: T,
  storage: StorageAdapter = browserStorage
): T {
  try {
    const storedData = storage.getItem(key);

    if (storedData === null) {
      return fallback;
    }

    return JSON.parse(storedData) as T;
  } catch {
    return fallback;
  }
}

export function removeData(
  key: string,
  storage: StorageAdapter = browserStorage
): void {
  storage.removeItem(key);
}
