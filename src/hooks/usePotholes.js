import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  loadPotholes,
  savePotholes,
  isStorageAvailable,
  wasDemoSeeded,
  markDemoSeeded,
} from '../utils/storage.js';
import { generateId } from '../utils/id.js';
import { DEMO_POTHOLE_SEEDS, isInNoPotholeZone } from '../data/demoPotholes.js';
import { DEMO_PHOTOS } from '../data/demoPhotos.js';
import { getSeverityFromDepth } from '../config/severityConfig.js';
import { snapManyToRoad } from '../utils/snapToRoad.js';

// Set VITE_DEMO_DATA=false in .env to stop auto-loading fake potholes.
const AUTO_DEMO = import.meta.env.VITE_DEMO_DATA !== 'false';
const DAY_MS = 24 * 60 * 60 * 1000;

// Bump this when the demo set changes so old saved demo pins get replaced.
const DEMO_VERSION = 3;

function buildDemoPotholes() {
  const now = Date.now();
  return DEMO_POTHOLE_SEEDS.map((s, i) => {
    // Each pin gets one real photo; depth & size come from that photo's measurements.
    const ph = DEMO_PHOTOS[i % DEMO_PHOTOS.length];
    const depthCm = ph ? ph.depthCm : s.depthCm;
    return {
    id: `demo_${i}`,
    latitude: s.lat,
    longitude: s.lng,
    depthCm,
    lengthCm: ph ? ph.lengthCm : null,
    widthCm: ph ? ph.widthCm : null,
    severity: getSeverityFromDepth(depthCm),
    measurementMethod: i % 3 === 0 ? 'manual' : 'photo',
    createdAt: now - s.daysAgo * DAY_MS - (i * 37 % 600) * 60 * 1000,
    roadName: s.road,
    photo: ph ? `/demo-potholes/pothole-${ph.n}.jpg` : null,
    photoFull: ph ? `/demo-potholes/pothole-${ph.n}-full.jpg` : null,
    isDemo: true,
    demoVersion: DEMO_VERSION,
    snapped: false,
    };
  });
}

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
    ({ latitude, longitude, depthCm, severity, measurementMethod, photo }) => {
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
        photo: photo || null,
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

  // Move demo pins onto the nearest real road and pick up the OSM street name.
  const snapDemoPotholes = useCallback(
    async (list) => {
      const pending = list.filter((p) => p.isDemo && !p.snapped);
      if (!pending.length) return;
      const snapped = await snapManyToRoad(pending);
      const byId = new Map();
      pending.forEach((p, i) => {
        const sp = snapped[i];
        // Never let a pin snap into an area where no pothole was seen (e.g. Thapar campus).
        if (sp && !isInNoPotholeZone(sp.latitude, sp.longitude)) byId.set(p.id, sp);
      });
      if (!byId.size) return;
      setPotholes((prev) => {
        const next = prev.map((p) => {
          const s = byId.get(p.id);
          if (!s) return p;
          return {
            ...p,
            latitude: s.latitude,
            longitude: s.longitude,
            roadName: s.roadName || p.roadName,
            snapped: true,
          };
        });
        persist(next);
        return next;
      });
    },
    [persist]
  );

  const loadDemoData = useCallback(() => {
    const demo = buildDemoPotholes();
    setPotholes((prev) => {
      const next = [...prev.filter((p) => !p.isDemo), ...demo];
      persist(next);
      return next;
    });
    markDemoSeeded();
    snapDemoPotholes(demo);
  }, [persist, snapDemoPotholes]);

  const clearDemoData = useCallback(() => {
    setPotholes((prev) => {
      const next = prev.filter((p) => !p.isDemo);
      persist(next);
      return next;
    });
  }, [persist]);

  // First visit: auto-load demo potholes; later visits: finish any unsnapped ones.
  const didInit = useRef(false);
  useEffect(() => {
    if (didInit.current) return;
    didInit.current = true;
    const hasOldDemo = potholes.some((p) => p.isDemo && p.demoVersion !== DEMO_VERSION);
    if ((AUTO_DEMO && !wasDemoSeeded() && potholes.length === 0) || hasOldDemo) {
      loadDemoData();
    } else {
      snapDemoPotholes(potholes);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const hasDemoData = potholes.some((p) => p.isDemo);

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

  return {
    potholes,
    addPothole,
    deletePothole,
    stats,
    storageError,
    setStorageError,
    loadDemoData,
    clearDemoData,
    hasDemoData,
  };
}
