import { useCallback, useMemo, useState } from 'react';
import { loadPotholes, savePotholes, isStorageAvailable } from '../utils/storage.js';
import { generateId } from '../utils/id.js';

/**
 * usePotholes
 *
 * Owns the pothole list: loads it from localStorage on mount, and
 * persists it back on every add/delete. Also derives the dashboard
 * statistics so App.jsx and Dashboard.jsx don't recompute them
 * separately.
 */
export function usePotholes() {
  const [potholes, setPotholes] = useState(() => loadPotholes());
  const [storageError, setStorageError] = useState(
    isStorageAvailable() ? null : 'Your browser is blocking local storage, so pothole reports will not be saved after you leave this page.'
  );

  const persist = useCallback((next) => {
    const ok = savePotholes(next);
    if (!ok) {
      setStorageError('Could not save your changes to local storage. Reports may be lost on refresh.');
    }
  }, []);

  const addPothole = useCallback(
    ({ latitude, longitude, depthCm, severity, measurementMethod }) => {
      if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
        setStorageError('Could not save pothole: invalid coordinates.');
        return null;
      }
      const pothole = {
        id: generateId(),
        latitude,
        longitude,
        depthCm: Number.isFinite(depthCm) ? Number(depthCm.toFixed(1)) : null,
        severity,
        measurementMethod: measurementMethod || 'manual',
        createdAt: Date.now(),
      };
      setPotholes((prev) => {
        const next = [pothole, ...prev];
        persist(next);
        return next;
      });
      return pothole;
    },
    [persist]
  );

  const deletePothole = useCallback(
    (id) => {
      setPotholes((prev) => {
        const next = prev.filter((p) => p.id !== id);
        persist(next);
        return next;
      });
    },
    [persist]
  );

  const stats = useMemo(() => {
    const total = potholes.length;
    const counts = { low: 0, medium: 0, high: 0 };
    let depthSum = 0;
    let depthCount = 0;
    let maxDepth = 0;

    for (const p of potholes) {
      if (counts[p.severity] !== undefined) counts[p.severity] += 1;
      if (Number.isFinite(p.depthCm)) {
        depthSum += p.depthCm;
        depthCount += 1;
        if (p.depthCm > maxDepth) maxDepth = p.depthCm;
      }
    }

    return {
      total,
      low: counts.low,
      medium: counts.medium,
      high: counts.high,
      averageDepth: depthCount > 0 ? depthSum / depthCount : 0,
      maxDepth,
    };
  }, [potholes]);

  return { potholes, addPothole, deletePothole, stats, storageError, setStorageError };
}
