/**
 * snapToRoad.js
 *
 * Moves a lat/lng onto the nearest drivable road using the public
 * OSRM "nearest" API (OpenStreetMap data, no API key). Returns the
 * snapped point and the OSM street name. If the request fails or the
 * nearest road is too far away, returns null and the caller keeps the
 * original coordinates.
 */

const OSRM_NEAREST = 'https://router.project-osrm.org/nearest/v1/driving';
const MAX_SNAP_DISTANCE_M = 300;

export async function snapToRoad(latitude, longitude) {
  try {
    const res = await fetch(`${OSRM_NEAREST}/${longitude},${latitude}?number=1`);
    if (!res.ok) return null;
    const data = await res.json();
    const wp = data && data.code === 'Ok' && data.waypoints && data.waypoints[0];
    if (!wp || !Array.isArray(wp.location)) return null;
    if (Number.isFinite(wp.distance) && wp.distance > MAX_SNAP_DISTANCE_M) return null;
    const [lng, lat] = wp.location;
    return { latitude: lat, longitude: lng, roadName: wp.name || null };
  } catch {
    return null;
  }
}

/** Snap many points one after another (gentle on the free public server). */
export async function snapManyToRoad(points, delayMs = 120) {
  const results = [];
  for (const p of points) {
    results.push(await snapToRoad(p.latitude, p.longitude));
    if (delayMs) await new Promise((r) => setTimeout(r, delayMs));
  }
  return results;
}
