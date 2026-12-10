import { useMemo } from "react";
import RespondentQuestion from "../form/question/RespondentQuestion.jsx";
import { fromApiQuestion } from "../form/question/questionApi.js";

const formatSubmitted = (iso) =>
  new Date(iso).toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

/**
 * Collection answer -> RespondentQuestion value.
 * TEMP: dummy answers hold option labels; the API returns option ids, so this
 * label lookup can go once the backend is wired up.
 */
const toValue = (q, answer) => {
  if (answer == null) return undefined;
  const idOf = (label) => q.options.find((o) => o.label === label)?.id;
  if (q.type === "Checkbox") return answer.map(idOf).filter((x) => x != null);
  if (q.type === "Multiple Choice" || q.type === "Dropdown") return idOf(answer);
  return answer;
};

/** Numbered, oldest-first list of responses; one can be expanded at a time. */
export default function ResponseList({ questions, responses, openId, onToggle }) {
  const editorQuestions = useMemo(() => questions.map(fromApiQuestion), [questions]);
  const sorted = useMemo(
    () =>
      [...responses].sort(
        (a, b) => new Date(a.submitted_at) - new Date(b.submitted_at),
      ),
    [responses],
  );

  if (sorted.length === 0) return <p className="hint">No responses yet.</p>;

  return (
    <ul className="response-list-cards">
      {sorted.map((r, i) => {
        const open = r.id === openId;
        return (
          <li key={r.id} className={`card response-card${open ? " is-open" : ""}`}>
            <button
              type="button"
              className="response-card_header"
              aria-expanded={open}
              aria-controls={`response-body-${r.id}`}
              onClick={() => onToggle(r.id)}
            >
              <span className="response-card_title">Response {i + 1}</span>
              <span className="hint">{formatSubmitted(r.submitted_at)}</span>
              <svg
                className="response-card_chevron"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M6 9l6 6 6-6" />
              </svg>
            </button>
            <div
              id={`response-body-${r.id}`}
              className="response-card_body"
              inert={!open}
            >
              <div className="response-card_inner">
                {editorQuestions.map((q) => (
                  <RespondentQuestion
                    key={q.id}
                    question={q}
                    value={toValue(q, r.answers[q.id])}
                    onChange={() => {}}
                    readOnly
                  />
                ))}
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
