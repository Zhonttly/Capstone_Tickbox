import { useState } from "react";
import { Link } from "react-router";
// TEMP: dummy data; remove this import and the `forms` line below when wiring the backend
import TextResponseList from "./TextResponseList.jsx";
import ChoiceResponseChart from "./ChoiceResponseChart.jsx";
import HistogramChart from "./HistogramChart.jsx";
import ResponseList from "./ResponseList.jsx";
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
    items: counts.map((c) => ({
      ...c,
      pct: total ? (c.count / total) * 100 : 0,
    })),
  };
};

/** Scale tallies per whole number. TEMP: dummy answers are plain numbers; the API returns number_value / a distribution map. */
const scaleStats = (form, q) => {
  const min = q.scale_min ?? 1;
  const max = q.scale_max ?? 5;
  const counts = Array(max - min + 1).fill(0);
  let total = 0;
  let sum = 0;
  for (const r of form.responses) {
    const v = r.answers[q.id];
    if (!Number.isInteger(v) || v < min || v > max) continue;
    counts[v - min] += 1;
    total += 1;
    sum += v;
  }
  const average = total ? sum / total : 0;
  const mode = min + counts.indexOf(Math.max(...counts));
  return {
    total,
    bars: counts.map((count, i) => ({ label: String(min + i), count })),
    footer: [`Average ${average.toFixed(1)}`, `Most common ${mode}`],
  };
};

/** Date answers, oldest first, formatted like "Nov 8, 2026". TEMP: dummy answers are YYYY-MM-DD strings; the API returns date_value. */
const dateAnswers = (form, questionId) =>
  textAnswers(form, questionId)
    .sort()
    .map((d) =>
      new Date(`${d}T00:00:00`).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      }),
    );

/** Times each option was ticked. TEMP: dummy answers are arrays of option labels; the API returns option ids in answers[].options. */
const checkboxCounts = (form, q) => {
  const bars = (q.options ?? []).map((o) => ({
    label: o.label,
    count: form.responses.filter((r) => r.answers[q.id]?.includes(o.label))
      .length,
  }));
  return { bars, total: bars.reduce((sum, b) => sum + b.count, 0) };
};

/** Wide scales get the "Scrollable scale" badge. */
const isWideScale = (q) => (q.scale_max ?? 5) - (q.scale_min ?? 1) + 1 > 10;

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
  const [view, setView] = useState("questions"); // "questions" | "responses"
  const [openResponseId, setOpenResponseId] = useState(null);
  const selectForm = (id) => {
    setSelectedId(id);
    setView("questions");
    setOpenResponseId(null);
  };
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
                onClick={() => selectForm(f.id)}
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
            <button
              type="button"
              className={`stat${view === "responses" ? " stat-active" : ""}`}
              aria-pressed={view === "responses"}
              onClick={() => setView("responses")}
            >
              <div className="stat_label">Responses</div>
              <div className="stat_value">{selected.response_count}</div>
            </button>
            <button
              type="button"
              className={`stat${view === "questions" ? " stat-active" : ""}`}
              aria-pressed={view === "questions"}
              onClick={() => setView("questions")}
            >
              <div className="stat_label">Questions</div>
              <div className="stat_value">{selected.question_count}</div>
            </button>
          </div>
        </div>

        {view === "responses" ? (
          <ResponseList
            questions={selected.questions}
            responses={selected.responses}
            openId={openResponseId}
            onToggle={(id) => setOpenResponseId((cur) => (cur === id ? null : id))}
          />
        ) : selected.questions.length === 0 ? (
          <p className="hint">No questions to display.</p>
        ) : (
          selected.questions.map((q, i) => (
            <div key={q.id} className="card result-card">
              <div className="result-card_header">
                <span className="result-card_title">
                  {i + 1}. {q.label}
                </span>
                <span className="badge-type">
                  {q.question_type === "Scale" && isWideScale(q)
                    ? "Scrollable scale"
                    : q.question_type}
                </span>
              </div>
              {q.question_type === "Text Input" && (
                <TextResponseList
                  key={`${selected.id}-${q.id}`}
                  values={textAnswers(selected, q.id)}
                />
              )}
              {q.question_type === "Scale" && (
                <HistogramChart
                  key={`${selected.id}-${q.id}`}
                  {...scaleStats(selected, q)}
                />
              )}
              {q.question_type === "Checkbox" && (
                <HistogramChart
                  key={`${selected.id}-${q.id}`}
                  {...checkboxCounts(selected, q)}
                />
              )}
              {q.question_type === "Calendar" && (
                <TextResponseList
                  key={`${selected.id}-${q.id}`}
                  values={dateAnswers(selected, q.id)}
                  noun="date"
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
