/**
 * Vertical bar chart. `bars` is [{ label, count }]; `footer` is an optional
 * [left, right] pair shown under the axis (e.g. Scale's average / most common).
 */
export default function HistogramChart({
  bars,
  total,
  footer,
  emptyText = "No responses yet.",
}) {
  if (total === 0) return <p className="hint">{emptyText}</p>;

  const peak = Math.max(...bars.map((b) => b.count));
  return (
    <div className="histogram-wrap">
      <div className="histogram-scroll">
        <div className="histogram">
          {bars.map((b) => (
            <div
              key={b.label}
              className="histogram_bar"
              style={{ "--h": b.count / peak }}
              title={`${b.label}: ${b.count} ${b.count === 1 ? "response" : "responses"}`}
            >
              <span className="histogram_count">{b.count}</span>
            </div>
          ))}
        </div>
        <div className="histogram_axis">
          {bars.map((b) => (
            <span key={b.label}>{b.label}</span>
          ))}
        </div>
      </div>
      {footer && (
        <div className="histogram_meta">
          <span>{footer[0]}</span>
          <span>{footer[1]}</span>
        </div>
      )}
    </div>
  );
}
