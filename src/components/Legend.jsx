import { SEVERITY_THRESHOLDS_CM } from '../config/severityConfig.js';

export default function Legend() {
  return (
    <div className="legend">
      <div className="legend__title">Pothole severity</div>
      {['low', 'medium', 'high'].map((key) => {
        const meta = SEVERITY_THRESHOLDS_CM[key];
        return (
          <div className="legend__row" key={key}>
            <span className="legend__swatch" style={{ background: meta.color }} />
            <span>{meta.label}</span>
          </div>
        );
      })}
      <div className="legend__row" style={{ marginTop: 4, borderTop: '1px solid var(--line)', paddingTop: 6 }}>
        <span
          className="legend__swatch"
          style={{ background: '#1f7ae0', boxShadow: '0 0 0 3px rgba(31,122,224,0.25)' }}
        />
        <span>Your GPS location</span>
      </div>
    </div>
  );
}
