export default function Dashboard({ stats }) {
  const { total, low, medium, high, averageDepth, maxDepth } = stats;

  return (
    <div className="dashboard">
      <div className="stat-card">
        <div className="stat-card__label">Total potholes</div>
        <div className="stat-card__value">{total}</div>
      </div>
      <div className="stat-card">
        <div className="stat-card__label">Avg. depth</div>
        <div className="stat-card__value">{total ? `${averageDepth.toFixed(1)}` : '—'}
          {total ? <span style={{ fontSize: 12, marginLeft: 3 }}>cm</span> : null}
        </div>
      </div>
      <div className="stat-card">
        <div className="stat-card__label">Max depth</div>
        <div className="stat-card__value">{total ? `${maxDepth.toFixed(1)}` : '—'}
          {total ? <span style={{ fontSize: 12, marginLeft: 3 }}>cm</span> : null}
        </div>
      </div>
      <div className="stat-card stat-card--low">
        <div className="stat-card__label">🟢 Low</div>
        <div className="stat-card__value">{low}</div>
      </div>
      <div className="stat-card stat-card--medium">
        <div className="stat-card__label">🟠 Medium</div>
        <div className="stat-card__value">{medium}</div>
      </div>
      <div className="stat-card stat-card--high">
        <div className="stat-card__label">🔴 High</div>
        <div className="stat-card__value">{high}</div>
      </div>
    </div>
  );
}
