import { DESIGN_COLORS, findColor } from "./formTheme.js";

function ColorGroup({ name, value, onChange }) {
  return (
    <div className="design-panel_group">
      <div className="design-panel_label">
        {name}
        <span>{findColor(value).label}</span>
      </div>
      <div className="swatch-row" role="radiogroup" aria-label={name}>
        {DESIGN_COLORS.map((c) => {
          const selected = findColor(value).key === c.key;
          return (
            <button
              key={c.key}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={c.label}
              title={c.label}
              className={`swatch swatch-${c.key}${selected ? " swatch-selected" : ""}`}
              onClick={() => onChange(c.key)}
            >
              {selected && (
                <span className="material-symbols-outlined" aria-hidden="true">
                  check
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// Right-hand panel of the editor: pick the site and form background colors
export default function DesignPanel({
  siteColor,
  formColor,
  onSiteChange,
  onFormChange,
}) {
  return (
    <section className="card design-panel">
      <div>
        <h2>Design</h2>
        <p className="hint">Pick a color for each.</p>
      </div>
      <ColorGroup name="Site background" value={siteColor} onChange={onSiteChange} />
      <ColorGroup name="Form background" value={formColor} onChange={onFormChange} />
    </section>
  );
}
