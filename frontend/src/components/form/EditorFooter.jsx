/** Editor action bar. In view mode the View button becomes "Edit form" and Create is hidden. */
export default function EditorFooter({ isViewing = false, onToggleView }) {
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
        {!isViewing && (
          <button type="button" className="btn btn--primary">
            Create form
          </button>
        )}
      </div>
    </div>
  );
}
