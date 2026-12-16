import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { apiFetch } from "../../api/client.js";
import { useApp } from "../../state/AppContext.jsx";
import FormTheme from "../../components/form/FormTheme.jsx";
import RespondentQuestion from "../../components/question/respondent/RespondentQuestion.jsx";
import { fromApiQuestion } from "../../components/question/questionApi.js";
import "../../components/form/form.css";

// Owner view of a saved form: share link, publish toggle, edit, and a preview
export default function CreatedFormPage() {
  const { formId } = useParams();
  const navigate = useNavigate();
  const { token } = useApp();
  const [form, setForm] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setForm(null);
    setError("");
    Promise.all([
      apiFetch(`/forms/${formId}`, { token }),
      apiFetch(`/forms/${formId}/questions`, { token }),
    ])
      .then(([f, qs]) => {
        if (cancelled) return;
        setForm(f);
        setQuestions(qs.map(fromApiQuestion));
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, [formId, token]);

  if (error && !form) {
    return (
      <main className="page page-editor">
        <p className="field-error" role="alert">
          {error}
        </p>
      </main>
    );
  }
  if (!form) {
    return (
      <main className="page page-editor">
        <p className="hint">Loading form...</p>
      </main>
    );
  }

  const isPublished = form.status === "Published";
  const shareUrl = `${window.location.origin}/f/${formId}`;

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Couldn't copy the link. Select it and copy manually.");
    }
  }

  async function togglePublish() {
    setBusy(true);
    setError("");
    try {
      setForm(await apiFetch(`/forms/${formId}/publish`, { token, method: "PATCH" }));
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  }

  return (
    <FormTheme siteColor={form.site_bg_color} formColor={form.form_bg_color}>
    <main className="page page-editor">
      <div className="form-column stack">
        {/* Share And Publish Banner */}
        <section className="banner live-banner">
          <div>
            <div className="live-banner_title">
              {isPublished ? "Your form is live" : "Your form is a draft"}
            </div>
            <p className="hint">
              {isPublished
                ? "Share the link below. This preview is what respondents see; nothing entered here is saved."
                : "Publish the form to let people respond with the link."}
            </p>
          </div>
          <div className="live-banner_row">
            <input
              className="input"
              value={shareUrl}
              readOnly
              aria-label="Form link"
            />
            <button type="button" className="btn btn-primary" onClick={copyLink}>
              {copied ? "Copied!" : "Copy link"}
            </button>
            <button
              type="button"
              className="btn btn-outline"
              onClick={togglePublish}
              disabled={busy}
            >
              {isPublished ? "Unpublish" : "Publish"}
            </button>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => navigate(`/forms/${formId}/edit`)}
            >
              Edit form
            </button>
          </div>
          {error && (
            <p className="field-error" role="alert">
              {error}
            </p>
          )}
        </section>

        {/* Form Title And Description */}
        <section className="card card-accent form-header">
          <h2 className="view-title">{form.title || "Untitled form"}</h2>
          {form.description && (
            <p className="view-description">{form.description}</p>
          )}
        </section>

        {/* Question Preview */}
        {questions.map((q) => (
          <RespondentQuestion key={q.id} question={q} />
        ))}
      </div>
    </main>
    </FormTheme>
  );
}
