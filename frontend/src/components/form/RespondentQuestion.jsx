/** Read-only respondent-style rendering of one question (answers are never saved) */
export default function RespondentQuestion({ question }) {
  const { id, label, required, type, options } = question;
  const filled = (options || []).filter((o) => o.label.trim() !== "");

  // Scale is not implemented yet
  if (type === "Scale") return null;

  return (
    <article className="card respondent-card">
      <h3 className="respondent-card__title">
        {label || "Untitled question"}
        {required && <span className="required-mark" aria-label="required"> *</span>}
      </h3>

      {type === "Multiple Choice" &&
        filled.map((o) => (
          <label key={o.id} className="checkbox">
            <input type="radio" name={id} /> {o.label}
          </label>
        ))}

      {type === "Checkbox" &&
        filled.map((o) => (
          <label key={o.id} className="checkbox">
            <input type="checkbox" /> {o.label}
          </label>
        ))}

      {type === "Dropdown" && (
        <select className="select" defaultValue="">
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
        <textarea className="textarea" rows={4} placeholder="Your answer" />
      )}

      {type === "Calendar" && <input type="date" className="input" />}
    </article>
  );
}
