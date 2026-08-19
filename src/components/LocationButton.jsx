export default function LocationButton({ status, error, onLocate }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
      {status === 'error' && error && <div className="locate-status is-error">{error}</div>}
      {status === 'loading' && <div className="locate-status">Getting your GPS position…</div>}
      <button className="btn btn-dark" onClick={onLocate} disabled={status === 'loading'}>
        📍 {status === 'loading' ? 'Locating…' : 'Locate Me'}
      </button>
    </div>
  );
}
