import { useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { getSeverityMeta } from '../config/severityConfig.js';

const DEFAULT_CENTER = [30.3398, 76.3869]; // Punjab, India — neutral fallback, not a claimed GPS fix
const DEFAULT_ZOOM = 13;

function divIcon(html, size) {
  return L.divIcon({
    html,
    className: 'no-default-icon-style',
    iconSize: size,
    iconAnchor: [size[0] / 2, size[1]],
    popupAnchor: [0, -size[1]],
  });
}

function userIcon() {
  return L.divIcon({
    html: '<div class="user-dot"></div>',
    className: 'no-default-icon-style',
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  });
}

function potholeIcon(severity) {
  const meta = getSeverityMeta(severity);
  return divIcon(
    `<div class="pothole-pin" style="background:${meta.color}"></div>`,
    [22, 22]
  );
}

function formatDate(ts) {
  try {
    return new Date(ts).toLocaleString(undefined, {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return '—';
  }
}

/** Reacts to imperative "fly to" requests (Locate Me, search selection). */
function FlyToController({ target }) {
  const map = useMap();
  useEffect(() => {
    if (target) {
      map.flyTo([target.latitude, target.longitude], target.zoom || 16, { duration: 1 });
    }
  }, [target, map]);
  return null;
}

/** Captures map clicks while in "select a location" mode. */
function ClickCapture({ active, onPick }) {
  useMapEvents({
    click(e) {
      if (active) onPick(e.latlng);
    },
  });
  return null;
}

export default function MapView({
  userLocation,
  potholes,
  selectionMode,
  onPickLocation,
  onDeletePothole,
  onOpenPhoto,
  flyTarget,
}) {
  const initialCenter = useMemo(() => {
    if (userLocation) return [userLocation.latitude, userLocation.longitude];
    return DEFAULT_CENTER;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <MapContainer
      center={initialCenter}
      zoom={DEFAULT_ZOOM}
      style={{ height: '100%', width: '100%' }}
      attributionControl={true}
    >
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        maxZoom={19}
      />

      <ClickCapture active={selectionMode} onPick={onPickLocation} />
      <FlyToController target={flyTarget} />

      {userLocation && (
        <Marker position={[userLocation.latitude, userLocation.longitude]} icon={userIcon()}>
          <Popup>
            <div className="pothole-popup">
              <div className="pothole-popup__title">Your location</div>
              <div className="pothole-popup__row">
                <span>Latitude</span>
                <span>{userLocation.latitude.toFixed(6)}</span>
              </div>
              <div className="pothole-popup__row">
                <span>Longitude</span>
                <span>{userLocation.longitude.toFixed(6)}</span>
              </div>
              {Number.isFinite(userLocation.accuracy) && (
                <div className="pothole-popup__row">
                  <span>Accuracy</span>
                  <span>±{Math.round(userLocation.accuracy)} m</span>
                </div>
              )}
            </div>
          </Popup>
        </Marker>
      )}

      {potholes.map((p) => {
        const meta = getSeverityMeta(p.severity);
        return (
          <Marker key={p.id} position={[p.latitude, p.longitude]} icon={potholeIcon(p.severity)}>
            <Popup minWidth={250} maxWidth={280}>
              <div className="pothole-popup">
                {p.photo ? (
                  <button
                    type="button"
                    className="pothole-popup__photo"
                    onClick={() => onOpenPhoto && onOpenPhoto(p)}
                    title="Click to enlarge"
                  >
                    <img src={p.photo} alt={`Pothole on ${p.roadName || 'road'}`} loading="lazy" />
                    <span className="pothole-popup__zoom">⤢ Enlarge</span>
                  </button>
                ) : (
                  <div className="pothole-popup__nophoto">No photo added</div>
                )}
                <div className="pothole-popup__title">
                  Pothole
                  {p.isDemo && (
                    <span
                      style={{
                        marginLeft: 6,
                        fontSize: 10,
                        fontWeight: 600,
                        padding: '2px 6px',
                        borderRadius: 999,
                        background: '#eee',
                        color: '#555',
                        verticalAlign: 'middle',
                      }}
                    >
                      DEMO
                    </span>
                  )}
                </div>
                {p.roadName && (
                  <div className="pothole-popup__row">
                    <span>Road</span>
                    <span>{p.roadName}</span>
                  </div>
                )}
                {Number.isFinite(p.lengthCm) && Number.isFinite(p.widthCm) && (
                  <div className="pothole-popup__row">
                    <span>Size</span>
                    <span>{p.lengthCm} × {p.widthCm} cm</span>
                  </div>
                )}
                <div className="pothole-popup__row">
                  <span>Depth</span>
                  <span>{Number.isFinite(p.depthCm) ? `${p.depthCm} cm` : '—'}</span>
                </div>
                <div className="pothole-popup__row">
                  <span>Severity</span>
                  <span>
                    <span className={`severity-badge severity-badge--${p.severity}`}>
                      {meta.emoji} {meta.label}
                    </span>
                  </span>
                </div>
                <div className="pothole-popup__row">
                  <span>Latitude</span>
                  <span>{p.latitude.toFixed(6)}</span>
                </div>
                <div className="pothole-popup__row">
                  <span>Longitude</span>
                  <span>{p.longitude.toFixed(6)}</span>
                </div>
                <div className="pothole-popup__row">
                  <span>Reported</span>
                  <span>{formatDate(p.createdAt)}</span>
                </div>
                <button className="pothole-popup__delete" onClick={() => onDeletePothole(p.id)}>
                  Delete
                </button>
              </div>
            </Popup>
          </Marker>
        );
      })}
    </MapContainer>
  );
}
