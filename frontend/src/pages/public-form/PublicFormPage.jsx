import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { apiFetch } from "../../api/client.js";
import FormTheme from "../../components/form/FormTheme.jsx";
import RespondentQuestion from "../../components/question/respondent/RespondentQuestion.jsx";
import { fromApiQuestion } from "../../components/question/questionApi.js";
import "../../components/form/form.css";

// Whether the respondent has given an answer to the question
function isAnswered(question, value) {
  switch (question.type) {
    case "Multiple Choice":
    case "Dropdown":
      return value !== undefined && value !== "";
    case "Checkbox":
      return Array.isArray(value) && value.length > 0;
    case "Text Input":
      return typeof value === "string" && value.trim() !== "";
    case "Calendar":
      return typeof value === "string" && value !== "";
    case "Scale":
      return typeof value === "number";
    default:
      return false;
  }
}

// Public respondent page (/f/:formId): loads a published form and submits answers
export default function PublicFormPage() {
  const { formId } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [loadError, setLoadError] = useState("");
  const [answers, setAnswers] = useState({});
  const [invalidIds, setInvalidIds] = useState([]);
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setForm(null);
    setLoadError("");
    apiFetch(`/public/forms/${formId}`)
      .then((data) => {
        if (cancelled) return;
        setForm(data);
        setQuestions((data.questions || []).map(fromApiQuestion));
      })
      .catch(() => {
        if (!cancelled) setLoadError("This form doesn't exist or isn't published.");
      });
    return () => {
      cancelled = true;
    };
  }, [formId]);

  function setAnswer(id, value) {
    setAnswers((prev) => ({ ...prev, [id]: value }));
    setInvalidIds((prev) => prev.filter((x) => x !== id));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitError("");

    // Required questions without an answer, in page order
    const missing = questions.filter(
      (q) => q.required && !isAnswered(q, answers[q.id]),
    );
    if (missing.length > 0) {
      setInvalidIds(missing.map((q) => q.id));
      const first = e.currentTarget.querySelector(
        `[data-question-id="${missing[0].id}"]`,
      );
      first?.scrollIntoView({ behavior: "smooth", block: "center" });
      first
        ?.querySelector("input, select, textarea")
        ?.focus({ preventScroll: true });
      return;
    }

    const payload = questions
      .filter((q) => isAnswered(q, answers[q.id]))
      .map((q) => ({ question_id: q.id, value: answers[q.id] }));

    setSubmitting(true);
    try {
      await apiFetch(`/public/forms/${formId}/responses`, {
        method: "POST",
        body: { answers: payload },
      });
      navigate("/submission", { state: { title: form.title } });
    } catch (err) {
      setSubmitError(err.message);
      setSubmitting(false);
    }
  }

  if (loadError) {
    return (
      <main className="page page-editor">
        <p className="field-error" role="alert">
          {loadError}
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

  return (
    <FormTheme siteColor={form.site_bg_color} formColor={form.form_bg_color}>
    <main className="page page-editor">
      <form className="form-column stack" onSubmit={handleSubmit} noValidate>
        {/* Form Title And Description */}
        <section className="card card-accent form-header">
          <h2 className="view-title">{form.title || "Untitled form"}</h2>
          {form.description && (
            <p className="view-description">{form.description}</p>
          )}
        </section>

        {/* Questions */}
        {questions.map((q) => (
          <RespondentQuestion
            key={q.id}
            question={q}
            value={answers[q.id]}
            onChange={(v) => setAnswer(q.id, v)}
            error={invalidIds.includes(q.id)}
          />
        ))}

        {/* Validation And Submit Errors */}
        {invalidIds.length > 0 && (
          <p className="field-error" role="alert">
            Please answer the highlighted required questions.
          </p>
        )}
        {submitError && (
          <p className="field-error" role="alert">
            {submitError}
          </p>
        )}

        {/* Submit Button */}
        <div className="form-actions form-actions-split">
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? "Submitting..." : "Submit"}
          </button>
          <span className="hint">Powered by Tickbox</span>
        </div>
      </form>
    </main>
    </FormTheme>
  );
}
