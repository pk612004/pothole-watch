import { useEffect, useRef, useState } from 'react';
import 'leaflet/dist/leaflet.css';
import MapView from './components/MapView.jsx';
import LocationButton from './components/LocationButton.jsx';
import Dashboard from './components/Dashboard.jsx';
import Legend from './components/Legend.jsx';
import SearchBox from './components/SearchBox.jsx';
import PotholeForm from './components/PotholeForm.jsx';
import { useGeolocation } from './hooks/useGeolocation.js';
import { usePotholes } from './hooks/usePotholes.js';

export default function App() {
  const { position, status, error, locate } = useGeolocation();
  const {
    potholes,
    addPothole,
    deletePothole,
    stats,
    storageError,
    setStorageError,
  } = usePotholes();

  const [selectionMode, setSelectionMode] = useState(false);
  const [pendingLocation, setPendingLocation] = useState(null);
  const [flyTarget, setFlyTarget] = useState(null);
  const [photoView, setPhotoView] = useState(null);

  const lastFlownFix = useRef(null);

  // Whenever a fresh GPS fix comes in, recenter the map on it once.
  useEffect(() => {
    if (!position) return;
    const key = `${position.latitude.toFixed(6)},${position.longitude.toFixed(6)}`;
    if (lastFlownFix.current === key) return;
    lastFlownFix.current = key;
    setFlyTarget({ latitude: position.latitude, longitude: position.longitude, zoom: 16, key: Date.now() });
  }, [position]);

  // Close the enlarged photo with the Esc key.
  useEffect(() => {
    if (!photoView) return;
    const onKey = (e) => e.key === 'Escape' && setPhotoView(null);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [photoView]);

  function startReportFlow() {
    setSelectionMode(true);
  }

  function cancelReportFlow() {
    setSelectionMode(false);
  }

  function handlePickLocation(latlng) {
    setPendingLocation({ latitude: latlng.lat, longitude: latlng.lng });
    setSelectionMode(false);
  }

  function handleSavePothole(data) {
    addPothole(data);
    setPendingLocation(null);
  }

  function handleSearchSelect({ latitude, longitude }) {
    setFlyTarget({ latitude, longitude, zoom: 16, key: Date.now() });
  }

  return (
    <div className="app">
      <header className="app-header">
        <div className="app-header__brand">
          <div className="app-header__mark">🕳️</div>
          <div>
            <div className="app-header__title">Pothole Watch</div>
            <div className="app-header__subtitle">GPS mapping · depth-based severity</div>
          </div>
        </div>

        <div className="gps-chip" title={status === 'error' ? error : 'Your last GPS fix'}>
          <span
            className={`gps-chip__dot ${
              status === 'success' ? 'is-live' : status === 'error' ? 'is-error' : ''
            }`}
          />
          <span className="gps-chip__coords">
            {position
              ? `${position.latitude.toFixed(5)}, ${position.longitude.toFixed(5)}`
              : status === 'loading'
              ? 'locating…'
              : 'no GPS fix yet'}
          </span>
        </div>
      </header>

      <Dashboard stats={stats} />

      {storageError && (
        <div className="banner-warning" style={{ margin: '10px 20px 0' }}>
          {storageError}{' '}
          <button
            style={{
              background: 'none',
              border: 'none',
              textDecoration: 'underline',
              cursor: 'pointer',
              color: 'inherit',
              padding: 0,
              font: 'inherit',
            }}
            onClick={() => setStorageError(null)}
          >
            Dismiss
          </button>
        </div>
      )}

      <div className={`map-wrap ${selectionMode ? 'is-selecting' : ''}`}>
        <SearchBox onSelect={handleSearchSelect} />
        <Legend />

        {selectionMode && (
          <div className="select-banner">
            Tap the map to mark the pothole location
            <button onClick={cancelReportFlow}>Cancel</button>
          </div>
        )}

        <MapView
          userLocation={position}
          potholes={potholes}
          selectionMode={selectionMode}
          onPickLocation={handlePickLocation}
          onDeletePothole={deletePothole}
          onOpenPhoto={setPhotoView}
          flyTarget={flyTarget}
        />

        <div className="map-actions">
          <LocationButton status={status} error={error} onLocate={locate} />
          <button className="btn btn-primary" onClick={startReportFlow} disabled={selectionMode}>
            + Report Pothole
          </button>
        </div>
      </div>

      {photoView && (
        <div className="lightbox" onClick={() => setPhotoView(null)}>
          <div className="lightbox__inner" onClick={(e) => e.stopPropagation()}>
            <button className="modal__close lightbox__close" onClick={() => setPhotoView(null)} aria-label="Close">
              ×
            </button>
            <img src={photoView.photoFull || photoView.photo} alt="Pothole" />
            <div className="lightbox__caption">
              <strong>{photoView.roadName || 'Pothole'}</strong>
              {Number.isFinite(photoView.lengthCm) && <span> · {photoView.lengthCm}×{photoView.widthCm} cm</span>}
              {Number.isFinite(photoView.depthCm) && <span> · {photoView.depthCm} cm deep</span>}
              <span className={`severity-badge severity-badge--${photoView.severity}`} style={{ marginLeft: 8, textTransform: 'capitalize' }}>
                {photoView.severity}
              </span>
              {photoView.isDemo && <span className="lightbox__demo">Dataset photo · demo location</span>}
            </div>
          </div>
        </div>
      )}

      {pendingLocation && (
        <PotholeForm
          location={pendingLocation}
          onSave={handleSavePothole}
          onCancel={() => setPendingLocation(null)}
        />
      )}
    </div>
  );
}
