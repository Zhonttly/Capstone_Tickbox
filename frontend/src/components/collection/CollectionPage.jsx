import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { useApp } from "../../state/AppContext.jsx";
import TextResponseList from "./responses/TextResponseList.jsx";
import ChoiceResponseChart from "./charts/ChoiceResponseChart.jsx";
import HistogramChart from "./charts/HistogramChart.jsx";
import ResponseList from "./responses/ResponseList.jsx";
import {
  checkboxCounts,
  choiceCounts,
  dateValues,
  fetchFormDetail,
  fetchForms,
  scaleStats,
  textValues,
} from "./collectionApi.js";
import "./CollectionPage.css";

// "MMM D", e.g. "Nov 8".
const formatEdited = (iso) =>
  new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });

const CHOICE_TYPES = ["Dropdown", "Multiple Choice"];

// Wide scales get the "Scrollable scale" badge for long questions
const isWideScale = (q) => (q.scale_max ?? 5) - (q.scale_min ?? 1) + 1 > 10;

// Manually drawn link icon (used in the "Share Link Button")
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

// Collection page: the signed-in user's forms and the responses collected for each.
export default function CollectionPage() {
  const { token } = useApp();
  const navigate = useNavigate();
  const [forms, setForms] = useState(null);
  const [formsError, setFormsError] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const [detail, setDetail] = useState(null); // { formId, questions, responses, results }
  const [detailError, setDetailError] = useState("");
  const [view, setView] = useState("questions"); // "questions" | "responses"
  const [openResponseId, setOpenResponseId] = useState(null);
  const [query, setQuery] = useState("");
  const [copiedId, setCopiedId] = useState(null);

  // Load the user's forms
  useEffect(() => {
    let cancelled = false;
    fetchForms(token)
      .then((data) => {
        if (cancelled) return;
        setForms(data);
        setSelectedId((cur) => cur ?? data[0]?.id ?? null);
      })
      .catch((err) => !cancelled && setFormsError(err.message));
    return () => {
      cancelled = true;
    };
  }, [token]);

  // Load questions, responses and results for the selected form
  useEffect(() => {
    if (selectedId == null) return;
    let cancelled = false;
    setDetailError("");
    fetchFormDetail(selectedId, token)
      .then((data) => !cancelled && setDetail({ formId: selectedId, ...data }))
      .catch((err) => !cancelled && setDetailError(err.message));
    return () => {
      cancelled = true;
    };
  }, [selectedId, token]);

  const selectForm = (id) => {
    setSelectedId(id);
    setView("questions");
    setOpenResponseId(null);
  };

  const shareLink = async (id) => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/f/${id}`);
      setCopiedId(id);
      setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 2000);
    } catch {
      setFormsError("Could not copy the link to your clipboard.");
    }
  };

  if (formsError && !forms) {
    return (
      <main className="page">
        <h1>Collection</h1>
        <p className="field-error" role="alert">
          {formsError}
        </p>
      </main>
    );
  }
  if (!forms) {
    return (
      <main className="page">
        <h1>Collection</h1>
        <p className="hint">Loading forms...</p>
      </main>
    );
  }

  // If the user has no forms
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

  const needle = query.trim().toLowerCase();
  const visibleForms = forms.filter((f) =>
    (f.title ?? "").toLowerCase().includes(needle),
  );
  const selected = forms.find((f) => f.id === selectedId) ?? forms[0];
  const loaded = detail?.formId === selected.id ? detail : null;

  return (
    <main className="page collection-grid">
      {/* Collection Sidebar Panel */}
      <aside className="collection-sidebar">
        {/* Sidebar Header */}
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
        {formsError && (
          <p className="field-error" role="alert">
            {formsError}
          </p>
        )}
        {visibleForms.length === 0 && (
          <p className="hint">No forms match your search.</p>
        )}

        {/* Form List */}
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
                  {/* Form Card Information */}
                  <span className="form-list_title">
                    {f.title || "Untitled form"}
                  </span>
                  <span className="form-list_meta">
                    <span className="hint">
                      {f.response_count}{" "}
                      {f.response_count === 1 ? "response" : "responses"}
                    </span>
                    {f.updated_at && (
                      <span className="hint">
                        Edited {formatEdited(f.updated_at)}
                      </span>
                    )}
                  </span>
                </button>
                {/* Form Card Buttons */}
                <div className="form-list_actions">
                  <button
                    type="button"
                    className="btn btn-sm btn-outline"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/forms/${f.id}/edit`);
                    }}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-primary"
                    onClick={(e) => {
                      e.stopPropagation();
                      shareLink(f.id);
                    }}
                  >
                    <LinkIcon />
                    {copiedId === f.id ? "Copied!" : "Share link"}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </aside>

      {/* Main Collection Body Header */}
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
              <div className="stat_value">
                {loaded ? loaded.questions.length : "–"}
              </div>
            </button>
          </div>
        </div>

        {detailError ? (
          <p className="field-error" role="alert">
            {detailError}
          </p>
        ) : !loaded ? (
          <p className="hint">Loading results...</p>
        ) : view === "responses" ? (
          <ResponseList
            questions={loaded.questions}
            responses={loaded.responses}
            openId={openResponseId}
            onToggle={(id) =>
              setOpenResponseId((cur) => (cur === id ? null : id))
            }
          />
        ) : loaded.questions.length === 0 ? (
          <p className="hint">No questions to display.</p>
        ) : (
          loaded.questions.map((q, i) => {
            const result = loaded.results[q.id];
            const key = `${selected.id}-${q.id}`;
            return (
              <div key={q.id} className="card result-card">
                {/* Question Headers */}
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

                {/* Response Data Displays */}
                {q.question_type === "Text Input" && (
                  <TextResponseList key={key} values={textValues(result)} />
                )}
                {q.question_type === "Scale" && (
                  <HistogramChart key={key} {...scaleStats(q, result)} />
                )}
                {q.question_type === "Checkbox" && (
                  <HistogramChart key={key} {...checkboxCounts(result)} />
                )}
                {q.question_type === "Calendar" && (
                  <TextResponseList
                    key={key}
                    values={dateValues(result)}
                    noun="date"
                  />
                )}
                {CHOICE_TYPES.includes(q.question_type) && (
                  <ChoiceResponseChart key={key} {...choiceCounts(result)} />
                )}
              </div>
            );
          })
        )}
      </section>
    </main>
  );
}
