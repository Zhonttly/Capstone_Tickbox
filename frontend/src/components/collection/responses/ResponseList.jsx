import { useMemo } from "react";
import RespondentQuestion from "../../question/respondent/RespondentQuestion.jsx";
import { fromApiQuestion } from "../../question/questionApi.js";
import { respondentValue } from "../collectionApi.js";
import "./ResponseList.css";

const formatSubmitted = (iso) =>
  new Date(iso).toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

// Numbered, oldest-first list of responses; one can be expanded at a time.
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
            {/* Response Header */}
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
            {/* Response Answers */}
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
                    value={respondentValue(q, r.answersByQuestion[q.id])}
                    onChange={() => {}}
                    readOnly
                    instanceId={r.id}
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
