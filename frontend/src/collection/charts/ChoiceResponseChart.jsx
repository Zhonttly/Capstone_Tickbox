import { useState } from "react";
import "./ChoiceResponseChart.css";

// Blues from the design tokens (--chart-1..3). Up to 6 unique colors for now
const COLORS = [
  "#2f72b8",
  "#5b9fdc",
  "#9cc5ec",
  "#1d4f85",
  "#7fb0e0",
  "#c4dcf2",
];
const EMPTY_COLOR = "#e6eef7";

// Assign colors to each "bar". Loops through already-used colors if more than 6 items exist
const color = (i) => COLORS[i % COLORS.length];

// Manually Drawn Icons
const CircularIcon = () => (
  <svg
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </svg>
);

const HorizontalIcon = () => (
  <svg
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    aria-hidden="true"
  >
    <path d="M4 7h16M4 12h10M4 17h13" />
  </svg>
);

// conic-gradient stops from cumulative percentages.
function donutBackground(items, total) {
  if (total === 0) return EMPTY_COLOR;
  let start = 0;
  const stops = [];
  items.forEach((item, i) => {
    if (item.count === 0) return;
    const end = start + (item.count / total) * 100;
    stops.push(`${color(i)} ${start}% ${end}%`);
    start = end;
  });
  return `conic-gradient(${stops.join(", ")})`;
}

// Response breakdown for Dropdown / Multiple Choice questions.
export default function ChoiceResponseChart({ items, total }) {
  const [view, setView] = useState("circular");

  return (
    <>
      <div
        className="segmented segmented-inline"
        role="group"
        aria-label="Chart style"
      >
        <button
          type="button"
          className={`segmented_item${view === "circular" ? " segmented_item-active" : ""}`}
          aria-pressed={view === "circular"}
          onClick={() => setView("circular")}
        >
          <CircularIcon />
          Circular
        </button>
        <button
          type="button"
          className={`segmented_item${view === "horizontal" ? " segmented_item-active" : ""}`}
          aria-pressed={view === "horizontal"}
          onClick={() => setView("horizontal")}
        >
          <HorizontalIcon />
          Horizontal
        </button>
      </div>

      {/* Circular/Donut View */}
      {view === "circular" ? (
        <div className="chart-row">
          <div className="donut" role="img" aria-label={`${total} responses`}>
            <div
              className="donut_ring"
              style={{ background: donutBackground(items, total) }}
            />
            <div className="donut_center">
              <strong>{total}</strong>
              <span>{total === 1 ? "response" : "responses"}</span>
            </div>
          </div>
          <div className="legend">
            {items.map((item, i) => (
              <div key={item.id} className="legend_row">
                <span className="legend_dot" style={{ background: color(i) }} />
                <span>{item.label}</span>
                <span className="legend_value">
                  {item.count} · {Math.round(item.pct)}%
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="hbar-list">
          {/* Horizontal Bar Graph View */}
          {items.map((item, i) => (
            <div key={item.id} className="hbar">
              <span className="hbar_label" title={item.label}>
                {item.label}
              </span>
              <div className="hbar_track">
                <div
                  className="hbar_fill"
                  style={{ width: `${item.pct}%`, background: color(i) }}
                />
              </div>
              <span className="hbar_value">
                {item.count} · {Math.round(item.pct)}%
              </span>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
