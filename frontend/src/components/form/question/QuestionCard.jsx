import QuestionTypeSelect from "./QuestionTypeSelect.jsx";
import QuestionBody from "./QuestionBody.jsx";
import { QUESTION_TYPE_DESCRIPTIONS } from "./questionTypes.js";

/** A single question: label, type dropdown, and action footer */
export default function QuestionCard({ question, onChange, onDelete, onCopy }) {
  return (
    // tabIndex lets clicks on empty card space focus the card (drives :focus-within highlight)
    <article className="card question-card" tabIndex={-1}>
      <div className="question-card__header">
        <input
          type="text"
          className="input input--ghost"
          placeholder="Untitled question"
          aria-label="Question label"
          value={question.label}
          onChange={(e) => onChange(question.id, { label: e.target.value })}
        />
        <QuestionTypeSelect
          value={question.type}
          onChange={(type) => onChange(question.id, { type })}
        />
      </div>

      <QuestionBody question={question} onChange={onChange} />

      {QUESTION_TYPE_DESCRIPTIONS[question.type] && (
        <p className="question-card__description">
          {QUESTION_TYPE_DESCRIPTIONS[question.type]}
        </p>
      )}

      <div className="question-card__footer">
        <label className="checkbox">
          <input
            type="checkbox"
            checked={question.required}
            onChange={(e) =>
              onChange(question.id, { required: e.target.checked })
            }
          />
          <span className="checkbox__label">Required</span>
        </label>
        <button
          type="button"
          className="icon-btn"
          aria-label="Copy question"
          onClick={() => onCopy(question.id)}
        >
          <span className="material-symbols-outlined" aria-hidden="true">
            content_copy
          </span>
        </button>
        <button
          type="button"
          className="icon-btn icon-btn--danger"
          aria-label="Delete question"
          onClick={() => onDelete(question.id)}
        >
          <span className="material-symbols-outlined" aria-hidden="true">
            delete
          </span>
        </button>
      </div>
    </article>
  );
}
