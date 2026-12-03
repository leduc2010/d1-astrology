import { readString, writeString } from './storage/codec';
import type { KeyValueStore } from './storage/keyValueStore';
import { PreferencesFile } from './storage/preferencesFile';

/**
 * Vedic AI readings kept on the device, so opening one again costs nothing, and the readings the
 * owner unlocked with a rewarded ad. RN-only. Keys are opaque (a hash of the chart facts plus the
 * reading kind, and the language for texts); no birth data is stored here beyond the reading text.
 */
export interface VedicReadingRepository {
  reading(key: string): Promise<string | null>;
  saveReading(key: string, text: string): Promise<void>;
  isUnlocked(key: string): Promise<boolean>;
  unlock(key: string): Promise<void>;
  /** Forgets every reading and unlock (erase-all). */
  clear(): Promise<void>;
}

/** Namespace for the Vedic readings store. */
export const VEDIC_READINGS_FILE = 'vedic_readings';

const READING = 'r:';
const UNLOCK = 'u:';
/** Readings kept at most; past it, the first in store order are dropped (roughly the oldest). */
export const MAX_VEDIC_READINGS = 40;

class StoredVedicReadingRepository implements VedicReadingRepository {
  constructor(private readonly file: PreferencesFile) {}

  async reading(key: string): Promise<string | null> {
    return readString(await this.file.data(), READING + key);
  }

  async saveReading(key: string, text: string): Promise<void> {
    await this.file.edit((prefs) => {
      prefs.delete(READING + key);
      writeString(prefs, READING + key, text);
      const readings = [...prefs.keys()].filter((k) => k.startsWith(READING));
      for (const old of readings.slice(0, Math.max(0, readings.length - MAX_VEDIC_READINGS))) prefs.delete(old);
    });
  }

  async isUnlocked(key: string): Promise<boolean> {
    return readString(await this.file.data(), UNLOCK + key) === '1';
  }

  async unlock(key: string): Promise<void> {
    await this.file.edit((prefs) => writeString(prefs, UNLOCK + key, '1'));
  }

  async clear(): Promise<void> {
    await this.file.edit((prefs) => prefs.clear());
  }
}

export function createVedicReadingRepository(store: KeyValueStore): VedicReadingRepository {
  return new StoredVedicReadingRepository(new PreferencesFile(store, VEDIC_READINGS_FILE));
}

/** Namespace for the match readings store (P13; same shape, keys are a hash of the pair's findings). */
export const MATCH_READINGS_FILE = 'match_readings';

export function createMatchReadingRepository(store: KeyValueStore): VedicReadingRepository {
  return new StoredVedicReadingRepository(new PreferencesFile(store, MATCH_READINGS_FILE));
}
