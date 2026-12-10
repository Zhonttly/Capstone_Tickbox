import QuestionCard from "./QuestionCard.jsx";
import "./QuestionEditor.css";

// Ordered list of question cards
export default function QuestionList({
  questions,
  onChange,
  onDelete,
  onCopy,
}) {
  if (questions.length === 0) {
    return (
      <p className="option-help">
        No questions yet. Use "Add question" to get started.
      </p>
    );
  }

  return (
    <>
      {questions.map((question) => (
        <QuestionCard
          key={question.id}
          question={question}
          onChange={onChange}
          onDelete={onDelete}
          onCopy={onCopy}
        />
      ))}
    </>
  );
}
