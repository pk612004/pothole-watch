import { useState } from 'react';
import DepthMeasurement from './DepthMeasurement.jsx';
import { compressImage } from '../utils/compressImage.js';
import { getSeverityFromDepth, getSeverityMeta, SEVERITY_ORDER } from '../config/severityConfig.js';

export default function PotholeForm({ location, onSave, onCancel }) {
  const [depthCm, setDepthCm] = useState(null);
  const [method, setMethod] = useState(null);
  const [severityOverride, setSeverityOverride] = useState(null);
  const [photo, setPhoto] = useState(null);
  const [photoBusy, setPhotoBusy] = useState(false);

  const autoSeverity = depthCm != null ? getSeverityFromDepth(depthCm) : null;
  const severity = severityOverride || autoSeverity;

  async function handleDepthConfirmed(depth, measurementMethod, imageSrc) {
    setDepthCm(depth);
    setMethod(measurementMethod);
    setSeverityOverride(null);
    if (imageSrc) {
      setPhotoBusy(true);
      setPhoto(await compressImage(imageSrc));
      setPhotoBusy(false);
    }
  }

  async function handlePhotoPick(e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    setPhotoBusy(true);
    setPhoto(await compressImage(file));
    setPhotoBusy(false);
  }

  function handleSave() {
    if (depthCm == null || !severity) return;
    onSave({
      latitude: location.latitude,
      longitude: location.longitude,
      depthCm,
      severity,
      measurementMethod: method,
      photo,
    });
  }

  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal__header">
          <div className="modal__title">Report a pothole</div>
          <button className="modal__close" onClick={onCancel} aria-label="Close">
            ×
          </button>
        </div>
        <div className="modal__subtitle">Location captured from your map tap</div>

        <div className="field-group">
          <label className="field-label">Location</label>
          <div className="coord-readout">
            <div className="coord-chip">
              <div className="coord-chip__label">Latitude</div>
              {location.latitude.toFixed(6)}
            </div>
            <div className="coord-chip">
              <div className="coord-chip__label">Longitude</div>
              {location.longitude.toFixed(6)}
            </div>
          </div>
        </div>

        <div className="field-group">
          <label className="field-label">Depth measurement</label>

          {depthCm == null ? (
            <DepthMeasurement onConfirm={handleDepthConfirmed} />
          ) : (
            <div className="depth-summary">
              <div>
                <div className="depth-summary__value">{depthCm} cm</div>
                <div className="depth-summary__meta">
                  {method === 'manual' ? 'Manually measured' : 'Estimated — photo & reference scale'}
                </div>
              </div>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => {
                  setDepthCm(null);
                  setMethod(null);
                }}
              >
                Remeasure
              </button>
            </div>
          )}
        </div>

        {depthCm != null && (
          <div className="field-group">
            <label className="field-label">Severity (from measured depth)</label>
            <div className="severity-picker">
              {SEVERITY_ORDER.map((key) => {
                const meta = getSeverityMeta(key);
                return (
                  <div
                    key={key}
                    className={`severity-option severity-option--${key} ${
                      severity === key ? 'is-active' : ''
                    }`}
                    onClick={() => setSeverityOverride(key)}
                  >
                    {meta.emoji} {meta.label}
                  </div>
                );
              })}
            </div>
            <div className="helper-text">
              Severity is calculated automatically from depth (thresholds live in{' '}
              <code>src/config/severityConfig.js</code>). Tap an option above to override it
              manually if needed.
            </div>
          </div>
        )}

        {depthCm != null && (
          <div className="field-group">
            <label className="field-label">Pothole photo (shown when the pin is clicked)</label>
            {photo ? (
              <div className="photo-field">
                <img src={photo} alt="Pothole" className="photo-field__img" />
                <div className="photo-field__actions">
                  <label className="btn btn-outline">
                    Change photo
                    <input type="file" accept="image/*" capture="environment" hidden onChange={handlePhotoPick} />
                  </label>
                  <button type="button" className="btn btn-outline" onClick={() => setPhoto(null)}>
                    Remove
                  </button>
                </div>
              </div>
            ) : (
              <label className="btn btn-outline btn-block" style={{ justifyContent: 'center' }}>
                {photoBusy ? 'Processing photo…' : '📷 Add a photo (optional)'}
                <input type="file" accept="image/*" capture="environment" hidden onChange={handlePhotoPick} />
              </label>
            )}
          </div>
        )}

        <div className="modal__actions">
          <button className="btn btn-outline" onClick={onCancel}>
            Cancel
          </button>
          <button className="btn btn-primary" disabled={depthCm == null || photoBusy} onClick={handleSave}>
            Save pothole
          </button>
        </div>
      </div>
    </div>
  );
}
