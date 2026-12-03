import { QUESTION_TYPES } from "./questionTypes.js";

/** Question type dropdown */
export default function QuestionTypeSelect({ value, onChange }) {
  return (
    <select
      className="select"
      aria-label="Question type"
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      <option value="" disabled>
        Select question type
      </option>
      {QUESTION_TYPES.map((type) => (
        <option key={type} value={type}>
          {type}
        </option>
      ))}
    </select>
  );
}
