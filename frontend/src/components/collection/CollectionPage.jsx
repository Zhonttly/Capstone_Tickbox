import { useEffect, useState } from "react";
import { Link } from "react-router";
import { apiFetch } from "../../api/client.js";
import { useApp } from "../../state/AppContext.jsx";

/** The signed-in user's forms */
export default function CollectionPage() {
  const { token } = useApp();
  const [forms, setForms] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    apiFetch("/forms", { token })
      .then((data) => {
        if (!cancelled) setForms(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  return (
    <main className="page">
      <h1>Collection</h1>
      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
      {!forms && !error && <p className="hint">Loading forms...</p>}
      {forms && forms.length === 0 && (
        <p className="hint">
          You have no forms yet. <Link to="/forms/new">Create your first form</Link>.
        </p>
      )}
      {forms && forms.length > 0 && (
        <ul className="collection-list">
          {forms.map((f) => (
            <li key={f.id} className="card collection-item">
              <div>
                <Link to={`/forms/${f.id}`} className="collection-item__title">
                  {f.title || "Untitled form"}
                </Link>
                <p className="hint">
                  {f.status} · {f.response_count ?? 0} responses · updated{" "}
                  {new Date(f.updated_at).toLocaleDateString()}
                </p>
              </div>
              <Link to={`/forms/${f.id}/edit`} className="btn btn--outline btn--sm">
                Edit
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
