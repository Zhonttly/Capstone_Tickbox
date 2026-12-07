/** Editor action bar. In view mode the View button becomes "Edit form" and the submit button is hidden. */
export default function EditorFooter({
  isViewing = false,
  onToggleView,
  onCreate,
  submitLabel = "Create form",
  submitting = false,
  error = "",
}) {
  return (
    <div className="editor-footer">
      <div className="editor-footer__inner">
        <button
          type="button"
          className="btn btn--outline"
          onClick={onToggleView}
        >
          {isViewing ? "Edit form" : "View"}
        </button>
        {!isViewing && error && (
          <span className="field-error" role="alert">
            {error}
          </span>
        )}
        {!isViewing && (
          <button
            type="button"
            className="btn btn--primary"
            onClick={onCreate}
            disabled={submitting}
          >
            {submitting ? "Saving..." : submitLabel}
          </button>
        )}
      </div>
    </div>
  );
}
