import { useState } from 'react';
import DepthMeasurement from './DepthMeasurement.jsx';
import { getSeverityFromDepth, getSeverityMeta, SEVERITY_ORDER } from '../config/severityConfig.js';

export default function PotholeForm({ location, onSave, onCancel }) {
  const [depthCm, setDepthCm] = useState(null);
  const [method, setMethod] = useState(null);
  const [severityOverride, setSeverityOverride] = useState(null);

  const autoSeverity = depthCm != null ? getSeverityFromDepth(depthCm) : null;
  const severity = severityOverride || autoSeverity;

  function handleDepthConfirmed(depth, measurementMethod) {
    setDepthCm(depth);
    setMethod(measurementMethod);
    setSeverityOverride(null);
  }

  function handleSave() {
    if (depthCm == null || !severity) return;
    onSave({
      latitude: location.latitude,
      longitude: location.longitude,
      depthCm,
      severity,
      measurementMethod: method,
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

        <div className="modal__actions">
          <button className="btn btn-outline" onClick={onCancel}>
            Cancel
          </button>
          <button className="btn btn-primary" disabled={depthCm == null} onClick={handleSave}>
            Save pothole
          </button>
        </div>
      </div>
    </div>
  );
}
