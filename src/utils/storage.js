/**
 * storage.js
 *
 * Thin wrapper around localStorage so the rest of the app never
 * touches window.localStorage directly. Swapping this out for a
 * real backend later just means changing this one file (each
 * function already returns/accepts plain JS values, not raw JSON).
 */

const STORAGE_KEY = 'pothole-mapper:potholes:v1';

export function loadPotholes() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    // Defensive filtering in case of corrupted/older records.
    return parsed.filter(
      (p) =>
        p &&
        typeof p.id !== 'undefined' &&
        Number.isFinite(Number(p.latitude)) &&
        Number.isFinite(Number(p.longitude))
    );
  } catch (err) {
    console.error('Failed to load potholes from localStorage:', err);
    return [];
  }
}

export function savePotholes(potholes) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(potholes));
    return true;
  } catch (err) {
    console.error('Failed to save potholes to localStorage:', err);
    return false;
  }
}

const DEMO_FLAG_KEY = 'pothole-mapper:demo-seeded:v1';

/** True once demo data has been auto-loaded (so we don't re-add it after the user clears it). */
export function wasDemoSeeded() {
  try {
    return window.localStorage.getItem(DEMO_FLAG_KEY) === '1';
  } catch {
    return false;
  }
}

export function markDemoSeeded() {
  try {
    window.localStorage.setItem(DEMO_FLAG_KEY, '1');
  } catch {
    /* ignore */
  }
}

export function isStorageAvailable() {
  try {
    const testKey = '__storage_test__';
    window.localStorage.setItem(testKey, '1');
    window.localStorage.removeItem(testKey);
    return true;
  } catch {
    return false;
  }
}
