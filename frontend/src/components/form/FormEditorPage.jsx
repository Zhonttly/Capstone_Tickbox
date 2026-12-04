import { useState } from "react";
import FormHeader from "./FormHeader.jsx";
import AddQuestionButton from "./AddQuestionButton.jsx";
import QuestionList from "./QuestionList.jsx";
import EditorFooter from "./EditorFooter.jsx";
import FormView from "./FormView.jsx";

/** Form editor page (local state only; no backend yet) */
export default function FormEditorPage() {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [questions, setQuestions] = useState([]);
  const [isViewing, setIsViewing] = useState(false);

  function addQuestion() {
    setQuestions((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        label: "",
        required: false,
        type: "", // unselected until the user picks a question type
        options: Array.from({ length: 3 }, () => ({
          id: crypto.randomUUID(),
          label: "",
        })),
      },
    ]);
  }

  function updateQuestion(id, changes) {
    setQuestions((prev) =>
      prev.map((q) => (q.id === id ? { ...q, ...changes } : q)),
    );
  }

  function deleteQuestion(id) {
    setQuestions((prev) => prev.filter((q) => q.id !== id));
  }

  // Copy is not implemented yet
  function copyQuestion() {}

  if (isViewing) {
    return (
      <>
        <FormView
          title={title}
          description={description}
          questions={questions}
          onEdit={() => setIsViewing(false)}
        />
        <EditorFooter isViewing onToggleView={() => setIsViewing(false)} />
      </>
    );
  }

  return (
    <>
      <main className="page page--editor">
        <div className="editor-grid">
          <aside className="editor-grid__side">
            <AddQuestionButton onClick={addQuestion} />
          </aside>

          <div className="editor-main">
            <FormHeader
              title={title}
              description={description}
              onTitleChange={setTitle}
              onDescriptionChange={setDescription}
            />
            <QuestionList
              questions={questions}
              onChange={updateQuestion}
              onDelete={deleteQuestion}
              onCopy={copyQuestion}
            />
          </div>
        </div>
      </main>
      <EditorFooter isViewing={false} onToggleView={() => setIsViewing(true)} />
    </>
  );
}
