import { getScaleRange } from "./questionTypes.js";

/** Editor body for Scale questions: numeric bounds and end labels */
export default function ScaleEditor({ question, onChange }) {
  const { minOk, maxOk, valid } = getScaleRange(question);
  const rangeError = minOk && maxOk && !valid;

  return (
    <div className="scale-editor">
      <input
        type="text"
        className="input input--ghost"
        aria-label="Low end label"
        placeholder="Low label (e.g. Poor)"
        value={question.scaleMinLabel}
        onChange={(e) =>
          onChange(question.id, { scaleMinLabel: e.target.value })
        }
      />
      <input
        type="text"
        className="input input--ghost"
        aria-label="High end label"
        placeholder="High label (e.g. Great)"
        value={question.scaleMaxLabel}
        onChange={(e) =>
          onChange(question.id, { scaleMaxLabel: e.target.value })
        }
      />

      <div className="field">
        <input
          type="text"
          inputMode="numeric"
          className={`input${!minOk || rangeError ? " input--invalid" : ""}`}
          aria-label="Scale low end number"
          aria-invalid={!minOk || rangeError}
          placeholder="Low end (e.g. 1)"
          value={question.scaleMin}
          onChange={(e) => onChange(question.id, { scaleMin: e.target.value })}
        />
        {!minOk && (
          <span className="option-help option-help--error">
            Enter a whole number
          </span>
        )}
      </div>

      <div className="field">
        <input
          type="text"
          inputMode="numeric"
          className={`input${!maxOk || rangeError ? " input--invalid" : ""}`}
          aria-label="Scale high end number"
          aria-invalid={!maxOk || rangeError}
          placeholder="High end (e.g. 5)"
          value={question.scaleMax}
          onChange={(e) => onChange(question.id, { scaleMax: e.target.value })}
        />
        {!maxOk && (
          <span className="option-help option-help--error">
            Enter a whole number
          </span>
        )}
        {rangeError && (
          <span className="option-help option-help--error">
            High end must be greater than low end
          </span>
        )}
      </div>
    </div>
  );
}
