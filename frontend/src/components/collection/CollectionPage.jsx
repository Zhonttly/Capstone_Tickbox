import { useState } from "react";
import { Link } from "react-router";
// TEMP: dummy data; remove this import and the `forms` line below when wiring the backend
import TextResponseList from "./TextResponseList.jsx";
import ChoiceResponseChart from "./ChoiceResponseChart.jsx";
import { DUMMY_FORMS } from "../../dummy/collectionDummyData.js";

/** "MMM D", e.g. "Nov 8". */
const formatEdited = (iso) =>
  new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });

/** Non-empty text answers for a question. TEMP: dummy shape is answers[questionId]; the API returns an answers array with text_value. */
const textAnswers = (form, questionId) =>
  form.responses
    .map((r) => r.answers[questionId])
    .filter((v) => v != null && String(v).trim() !== "");

const CHOICE_TYPES = ["Dropdown", "Multiple Choice"];

/** Per-option tallies. TEMP: dummy answers hold the option label; the API returns option ids in answers[].options. */
const choiceCounts = (form, q) => {
  const counts = (q.options ?? []).map((o) => ({
    id: o.id,
    label: o.label,
    count: form.responses.filter((r) => r.answers[q.id] === o.label).length,
  }));
  const total = counts.reduce((sum, c) => sum + c.count, 0);
  return {
    total,
    items: counts.map((c) => ({ ...c, pct: total ? (c.count / total) * 100 : 0 })),
  };
};

const LinkIcon = () => (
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
    <path d="M10 13a5 5 0 0 0 7.07 0l3-3a5 5 0 0 0-7.07-7.07l-1.5 1.5" />
    <path d="M14 11a5 5 0 0 0-7.07 0l-3 3a5 5 0 0 0 7.07 7.07l1.5-1.5" />
  </svg>
);

/** Collection page (currently showing dummy data, not yet connected to the backend). */
export default function CollectionPage() {
  const forms = DUMMY_FORMS; // TEMP: replace with fetched forms
  const [selectedId, setSelectedId] = useState(forms[0]?.id ?? null);
  const selected = forms.find((f) => f.id === selectedId) ?? forms[0];
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const visibleForms = forms.filter((f) =>
    (f.title ?? "").toLowerCase().includes(needle),
  );

  if (forms.length === 0) {
    return (
      <main className="page">
        <h1>Collection</h1>
        <p className="hint">
          You have no forms yet.{" "}
          <Link to="/forms/new">Create your first form</Link>.
        </p>
      </main>
    );
  }

  return (
    <main className="page collection-grid">
      <aside className="collection-sidebar">
        <div className="collection-sidebar_header">
          <h1>Collection</h1>
          <span className="hint">
            {forms.length} {forms.length === 1 ? "form" : "forms"}
          </span>
        </div>
        <input
          type="search"
          className="input"
          placeholder="Search forms"
          aria-label="Search forms"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <Link to="/forms/new" className="btn btn-primary btn-block">
          + New form
        </Link>
        {visibleForms.length === 0 && (
          <p className="hint">No forms match your search.</p>
        )}
        <ul className="form-list">
          {visibleForms.map((f) => {
            const active = f.id === selected.id;
            return (
              <li
                key={f.id}
                className={`form-list_item${active ? " form-list_item-active" : ""}`}
                onClick={() => setSelectedId(f.id)}
              >
                <button
                  type="button"
                  className="form-list_select"
                  aria-pressed={active}
                >
                  <span className="form-list_title">
                    {f.title || "Untitled form"}
                  </span>
                  <span className="form-list_meta">
                    <span className="hint">
                      {f.question_count} questions · {f.response_count}{" "}
                      responses
                    </span>
                    {f.updated_at && (
                      <span className="hint">
                        Edited {formatEdited(f.updated_at)}
                      </span>
                    )}
                  </span>
                </button>
                <div className="form-list_actions">
                  {/* No-op for now */}
                  <button
                    type="button"
                    className="btn btn-sm btn-outline"
                    onClick={(e) => e.stopPropagation()}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-primary"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <LinkIcon />
                    Share link
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </aside>

      <section className="results">
        <div className="results_header">
          <h2>{selected.title || "Untitled form"}</h2>
          <div className="results_stats">
            <div className="stat">
              <div className="stat_label">Responses</div>
              <div className="stat_value">{selected.response_count}</div>
            </div>
            <div className="stat">
              <div className="stat_label">Questions</div>
              <div className="stat_value">{selected.question_count}</div>
            </div>
          </div>
        </div>

        {selected.questions.length === 0 ? (
          <p className="hint">No questions to display.</p>
        ) : (
          selected.questions.map((q, i) => (
            <div key={q.id} className="card result-card">
              <div className="result-card_header">
                <span className="result-card_title">
                  {i + 1}. {q.label}
                </span>
                <span className="badge-type">{q.question_type}</span>
              </div>
              {q.question_type === "Text Input" && (
                <TextResponseList
                  key={`${selected.id}-${q.id}`}
                  values={textAnswers(selected, q.id)}
                />
              )}
              {CHOICE_TYPES.includes(q.question_type) && (
                <ChoiceResponseChart
                  key={`${selected.id}-${q.id}`}
                  {...choiceCounts(selected, q)}
                />
              )}
            </div>
          ))
        )}
      </section>
    </main>
  );
}
