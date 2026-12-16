import { useRef, useState } from "react";
import "./QuestionOutline.css";

// Sidebar list of questions: shows name + type, supports drag-and-drop
// (or arrow keys on the handle) reordering, deletion, and adding a new one
export default function QuestionOutline({
  questions,
  onAdd,
  onDelete,
  onReorder,
}) {
  const [dragIndex, setDragIndex] = useState(null);
  const [overIndex, setOverIndex] = useState(null);
  const handleRefs = useRef({});
  const count = questions.length;

  function endDrag() {
    setDragIndex(null);
    setOverIndex(null);
  }

  function handleDrop(e, index) {
    e.preventDefault();
    if (dragIndex !== null && dragIndex !== index) onReorder(dragIndex, index);
    endDrag();
  }

  function handleKeyDown(e, index, id) {
    const target = e.key === "ArrowUp" ? index - 1 : e.key === "ArrowDown" ? index + 1 : null;
    if (target === null) return;
    e.preventDefault();
    if (target < 0 || target >= count) return;
    onReorder(index, target);
    // Keep focus on the moved question's handle once it re-renders
    requestAnimationFrame(() => handleRefs.current[id]?.focus());
  }

  return (
    <section className="card question-outline" aria-label="Questions">
      <div className="question-outline_header">
        <div>
          <h2 className="question-outline_title">Questions</h2>
          <p className="question-outline_count">
            {count} {count === 1 ? "question" : "questions"}
          </p>
        </div>
        <button type="button" className="btn btn-primary btn-sm" onClick={onAdd}>
          <span className="material-symbols-outlined" aria-hidden="true">add</span>
          New
        </button>
      </div>

      {count === 0 ? (
        <p className="question-outline_hint">No questions yet.</p>
      ) : (
        <>
          <ul className="question-outline_list">
            {questions.map((q, i) => (
              <li
                key={q.id}
                className={
                  "question-outline_item" +
                  (dragIndex === i ? " is-dragging" : "") +
                  (overIndex === i && dragIndex !== null && dragIndex !== i
                    ? " is-over"
                    : "")
                }
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.effectAllowed = "move";
                  e.dataTransfer.setData("text/plain", String(i));
                  setDragIndex(i);
                }}
                onDragOver={(e) => {
                  if (dragIndex === null) return;
                  e.preventDefault();
                  setOverIndex(i);
                }}
                onDrop={(e) => handleDrop(e, i)}
                onDragEnd={endDrag}
              >
                <button
                  type="button"
                  className="question-outline_handle"
                  aria-label={`Reorder question ${i + 1}. Use arrow keys to move.`}
                  ref={(el) => {
                    if (el) handleRefs.current[q.id] = el;
                    else delete handleRefs.current[q.id];
                  }}
                  onKeyDown={(e) => handleKeyDown(e, i, q.id)}
                >
                  <span className="material-symbols-outlined" aria-hidden="true">
                    drag_indicator
                  </span>
                </button>
                <div className="question-outline_text">
                  <span className="question-outline_name">
                    {i + 1}. {q.label.trim() || "Untitled question"}
                  </span>
                  <span className="question-outline_type">
                    {q.type || "No type selected"}
                  </span>
                </div>
                <button
                  type="button"
                  className="icon-btn icon-btn-danger"
                  aria-label={`Delete question ${i + 1}`}
                  onClick={() => onDelete(q.id)}
                >
                  <span className="material-symbols-outlined" aria-hidden="true">
                    delete
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <p className="question-outline_hint">
            Drag the dots to reorder, or focus them and use the arrow keys.
          </p>
        </>
      )}
    </section>
  );
}
