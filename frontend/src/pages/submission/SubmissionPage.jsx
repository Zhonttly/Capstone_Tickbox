import { useLocation } from "react-router";
import "./SubmissionPage.css";

// Thank-you landing shown after a form is submitted (title is optional, e.g. on a direct visit)
export default function SubmissionPage() {
  const title = useLocation().state?.title;

  return (
    <main className="center-page">
      <section className="card card-accent submission">
        <div className="submission_body">
          <div className="submission_icon">
            <span className="material-symbols-outlined" aria-hidden="true">
              check
            </span>
          </div>
          {title && <p className="submission_form-name">{title}</p>}
          <h1>Thank you for your response</h1>
          <p className="subtitle">
            Your answers have been submitted. You can close this page now.
          </p>
        </div>
      </section>
    </main>
  );
}
