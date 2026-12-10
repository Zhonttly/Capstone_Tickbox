import { useState } from "react";
import "./TextResponseList.css";

const PREVIEW_COUNT = 5;

// Written answers for a text question: first 5, expandable to the full list.
export default function TextResponseList({ values, noun = "written" }) {
  const [expanded, setExpanded] = useState(false);

  if (values.length === 0) {
    return <p className="hint">No responses yet.</p>;
  }

  const canExpand = values.length > PREVIEW_COUNT;
  const shown = expanded ? values : values.slice(0, PREVIEW_COUNT);

  return (
    <>
      <ul className="response-list">
        {shown.map((v, i) => (
          <li key={i}>{v}</li>
        ))}
        {canExpand && !expanded && (
          <li className="response-list_more" aria-hidden="true">
            <b>...</b>
          </li>
        )}
      </ul>
      <div className="result-card_footer">
        {values.length} {noun} {values.length === 1 ? "response" : "responses"}
        {canExpand && (
          <>
            {" · "}
            {expanded ? (
              <button
                type="button"
                className="link-btn"
                onClick={() => setExpanded(false)}
              >
                Show first {PREVIEW_COUNT}
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-sm btn-outline"
                onClick={() => setExpanded(true)}
              >
                Show all {values.length} responses
              </button>
            )}
          </>
        )}
      </div>
    </>
  );
}
