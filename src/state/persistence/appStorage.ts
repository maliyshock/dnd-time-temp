export type StorageLike = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
};

function memoryStorage(): StorageLike {
  const entries = new Map<string, string>();

  return {
    getItem: key => entries.get(key) ?? null,
    setItem: (key, value) => {
      entries.set(key, value);
    },
  };
}

function defaultStorage(): StorageLike {
  try {
    if (globalThis.localStorage) return globalThis.localStorage;
  } catch {
    // Access to localStorage can throw in locked-down contexts.
  }

  return memoryStorage();
}

/** The one storage instance shared by every persisted slice of the app. */
export const appStorage: StorageLike = defaultStorage();
