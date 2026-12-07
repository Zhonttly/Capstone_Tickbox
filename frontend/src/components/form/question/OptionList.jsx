/** Editable, numbered list of options (Multiple Choice / Dropdown / Checkbox) */
export default function OptionList({ options, onChange }) {
  function updateOption(id, label) {
    onChange(options.map((o) => (o.id === id ? { ...o, label } : o)));
  }

  function removeOption(id) {
    onChange(options.filter((o) => o.id !== id));
  }

  function addOption() {
    onChange([...options, { id: crypto.randomUUID(), label: "" }]);
  }

  return (
    <div className="option-list">
      {options.map((option, i) => (
        <div className="option-row" key={option.id}>
          <span className="option-row__index">{i + 1}.</span>
          <input
            type="text"
            className="input input--ghost"
            placeholder={`Option ${i + 1}`}
            aria-label={`Option ${i + 1}`}
            value={option.label}
            onChange={(e) => updateOption(option.id, e.target.value)}
          />
          <button
            type="button"
            className="icon-btn"
            aria-label={`Remove option ${i + 1}`}
            onClick={() => removeOption(option.id)}
          >
            <span className="material-symbols-outlined" aria-hidden="true">close</span>
          </button>
        </div>
      ))}
      <button type="button" className="btn btn--dashed btn--sm option-list__add" onClick={addOption}>
        + Add option
      </button>
    </div>
  );
}
