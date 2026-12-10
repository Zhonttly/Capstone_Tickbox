import RespondentQuestion from "../question/respondent/RespondentQuestion.jsx";
import "./form.css";

// Read-only preview of the form as a respondent would see it (no submit)
export default function FormView({ title, description, questions, onEdit }) {
  return (
    <main className="page page-editor">
      <div className="form-column stack">
        <section className="banner live-banner">
          <div>
            <div className="live-banner_title">Your form is in View mode</div>
            <p className="hint">
              This is what respondents will see. Nothing entered here is saved.
            </p>
          </div>
          <div className="live-banner_row">
            <button type="button" className="btn btn-primary" onClick={onEdit}>
              Edit Form
            </button>
          </div>
        </section>

        <section className="card card-accent form-header">
          <h2 className="view-title">{title || "Untitled form"}</h2>
          {description && <p className="view-description">{description}</p>}
        </section>

        {questions.map((q) => (
          <RespondentQuestion key={q.id} question={q} />
        ))}
      </div>
    </main>
  );
}
