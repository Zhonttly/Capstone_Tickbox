import { useState } from "react";
import { getScaleRange } from "./questionTypes.js";

/**
 * Respondent-style rendering of one question.
 *
 * Controlled when `onChange` is given (the public form page): `value` is
 *   Multiple Choice / Dropdown -> option id (or "")
 *   Checkbox                   -> array of option ids
 *   Text Input / Calendar      -> string
 *   Scale                      -> number (or null)
 * Without `onChange` (editor preview) it keeps its own throwaway state.
 */
export default function RespondentQuestion({
  question,
  value: controlledValue,
  onChange,
  error = false,
  readOnly = false,
}) {
  const { id, label, required, type, options } = question;
  const filled = (options || []).filter((o) => o.label.trim() !== "");

  const [localValue, setLocalValue] = useState(undefined);
  const controlled = onChange !== undefined;
  const value = controlled ? controlledValue : localValue;
  const set = controlled ? onChange : setLocalValue;

  const selected = Array.isArray(value) ? value : [];

  function toggle(optionId) {
    set(
      selected.includes(optionId)
        ? selected.filter((x) => x !== optionId)
        : [...selected, optionId],
    );
  }

  return (
    <article
      id={`question-${id}`}
      data-question-id={id}
      className={`card respondent-card${error ? " respondent-card-error" : ""}${readOnly ? " respondent-card-readonly" : ""}`}
    >
      <h3 className="respondent-card_title">
        {label || "Untitled question"}
        {required && <span className="required-mark" aria-label="required"> *</span>}
      </h3>

      {type === "Multiple Choice" &&
        filled.map((o) => (
          <label key={o.id} className="checkbox">
            <input
              type="radio"
              name={`q-${id}`}
              checked={value === o.id}
              disabled={readOnly}
              onChange={() => set(o.id)}
            />{" "}
            {o.label}
          </label>
        ))}

      {type === "Checkbox" &&
        filled.map((o) => (
          <label key={o.id} className="checkbox">
            <input
              type="checkbox"
              checked={selected.includes(o.id)}
              disabled={readOnly}
              onChange={() => toggle(o.id)}
            />{" "}
            {o.label}
          </label>
        ))}

      {type === "Dropdown" && (
        <select
          className="select"
          disabled={readOnly}
          value={value === undefined || value === "" ? "" : String(value)}
          onChange={(e) =>
            set(filled.find((o) => String(o.id) === e.target.value)?.id ?? "")
          }
        >
          <option value="" disabled>
            Choose
          </option>
          {filled.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </select>
      )}

      {type === "Text Input" && (
        <textarea
          className="textarea"
          rows={4}
          placeholder={readOnly ? "No answer" : "Your answer"}
          disabled={readOnly}
          value={value ?? ""}
          onChange={(e) => set(e.target.value)}
        />
      )}

      {type === "Calendar" && (
        <input
          type="date"
          className="input"
          disabled={readOnly}
          value={value ?? ""}
          onChange={(e) => set(e.target.value)}
        />
      )}

      {type === "Scale" && (
        <ScaleInput
          question={question}
          value={typeof value === "number" ? value : null}
          onChange={set}
          readOnly={readOnly}
        />
      )}

      {error && (
        <p className="field-error" role="alert">
          This question is required.
        </p>
      )}
    </article>
  );
}

/** Slider between the configured bounds, in whole-number steps */
function ScaleInput({ question, value, onChange, readOnly }) {
  const { min, max, valid } = getScaleRange(question);

  if (!valid) return <p className="hint">This scale isn't configured yet.</p>;

  // Clamp in case the bounds changed since the value was set
  const current = Math.min(max, Math.max(min, value ?? min));

  // One tick per selectable value; on very wide scales only the ends
  const span = max - min;
  const ticks = [];
  if (span <= 100) {
    for (let v = min; v <= max; v += 1) ticks.push({ value: v, major: true });
  } else {
    ticks.push({ value: min, major: true }, { value: max, major: true });
  }

  return (
    <div data-answered={value !== null}>
      <p className="range_value">
        Selected: <strong>{current}</strong>
      </p>
      <input
        type="range"
        className="range"
        min={min}
        max={max}
        step={1}
        disabled={readOnly}
        value={current}
        aria-label={question.label || "Scale"}
        onChange={(e) => onChange(parseInt(e.target.value, 10))}
      />
      <div className="range_ticks" aria-hidden="true">
        {ticks.map((t) => (
          <span
            key={t.value}
            className={`range_tick${t.major ? " range_tick-major" : ""}`}
            style={{ "--pos": (t.value - min) / span }}
          />
        ))}
      </div>
      <div className="range_numbers" aria-hidden="true">
        {[min, (min + max) / 2, max].map((n, i) => (
          <strong key={i} className="range_number" style={{ "--pos": (n - min) / span }}>
            {n}
          </strong>
        ))}
      </div>
      <div className="range_labels">
        <span className="range_label-start">{question.scaleMinLabel}</span>
        <span className="range_label-end">{question.scaleMaxLabel}</span>
      </div>
    </div>
  );
}
