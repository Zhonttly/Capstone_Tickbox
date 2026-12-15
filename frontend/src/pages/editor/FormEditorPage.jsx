import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { apiFetch } from "../../api/client.js";
import { useApp } from "../../state/AppContext.jsx";
import FormHeader from "../../components/form/FormHeader.jsx";
import FormTheme from "../../components/form/FormTheme.jsx";
import DesignPanel from "../../components/form/DesignPanel.jsx";
import QuestionOutline from "../../components/question/editor/QuestionOutline.jsx";
import QuestionList from "../../components/question/editor/QuestionList.jsx";
import EditorFooter from "./EditorFooter.jsx";
import FormView from "../../components/form/FormView.jsx";
import { OPTION_TYPES } from "../../components/question/questionTypes.js";
import {
  filledOptions,
  fromApiQuestion,
  isLocalId,
  toApiQuestion,
  validateForm,
} from "../../components/question/questionApi.js";
import "../../components/form/form.css";
import "./editor.css";

// Form editor page: creates a new form, or edits an existing one (/forms/:formId/edit)
export default function FormEditorPage() {
  const navigate = useNavigate();
  const { formId } = useParams();
  const { token } = useApp();
  const isEdit = formId !== undefined;

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [questions, setQuestions] = useState([]);
  const [siteColor, setSiteColor] = useState("white");
  const [formColor, setFormColor] = useState("white");
  const [isViewing, setIsViewing] = useState(false);
  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  // Questions as last loaded from the server
  const saved = useRef([]);

  useEffect(() => {
    if (!isEdit) return;
    let cancelled = false;
    setLoading(true);
    Promise.all([
      apiFetch(`/forms/${formId}`, { token }),
      apiFetch(`/forms/${formId}/questions`, { token }),
    ])
      .then(([form, qs]) => {
        if (cancelled) return;
        const mapped = qs.map(fromApiQuestion);
        saved.current = mapped;
        setTitle(form.title ?? "");
        setDescription(form.description ?? "");
        setSiteColor(form.site_bg_color ?? "white");
        setFormColor(form.form_bg_color ?? "white");
        setQuestions(mapped);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(err.message);
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [formId, isEdit, token]);

  async function createForm() {
    const form = await apiFetch("/forms", {
      token,
      method: "POST",
      body: {
        title: title.trim(),
        description: description.trim(),
        site_bg_color: siteColor,
        form_bg_color: formColor,
      },
    });
    for (const q of questions) {
      await apiFetch(`/forms/${form.id}/questions`, {
        token,
        method: "POST",
        body: toApiQuestion(q, { forCreate: true }),
      });
    }
    await apiFetch(`/forms/${form.id}/publish`, { token, method: "PATCH" });
    return form.id;
  }

  async function saveForm() {
    await apiFetch(`/forms/${formId}`, {
      token,
      method: "PUT",
      body: {
        title: title.trim(),
        description: description.trim(),
        site_bg_color: siteColor,
        form_bg_color: formColor,
      },
    });

    // Remove questions deleted in the editor
    const keep = new Set(questions.map((q) => q.id));
    for (const old of saved.current) {
      if (!keep.has(old.id)) {
        await apiFetch(`/questions/${old.id}`, { token, method: "DELETE" });
      }
    }

    const orderedIds = [];
    for (const q of questions) {
      if (isLocalId(q.id)) {
        const created = await apiFetch(`/forms/${formId}/questions`, {
          token,
          method: "POST",
          body: toApiQuestion(q, { forCreate: true }),
        });
        orderedIds.push(created.id);
        continue;
      }
      await apiFetch(`/questions/${q.id}`, {
        token,
        method: "PATCH",
        body: toApiQuestion(q),
      });
      orderedIds.push(q.id);
      if (OPTION_TYPES.includes(q.type)) await syncOptions(q);
    }

    if (orderedIds.length > 0) {
      await apiFetch(`/forms/${formId}/questions/order`, {
        token,
        method: "PUT",
        body: { order: orderedIds },
      });
    }
  }

  // Bring an existing question's options in line with the editor
  async function syncOptions(q) {
    const before = saved.current.find((s) => s.id === q.id)?.options ?? [];
    const now = filledOptions(q);
    const nowIds = new Set(now.map((o) => o.id));
    for (const o of before) {
      if (!nowIds.has(o.id)) {
        await apiFetch(`/options/${o.id}`, { token, method: "DELETE" });
      }
    }
    for (const o of now) {
      if (isLocalId(o.id)) {
        await apiFetch(`/questions/${q.id}/options`, {
          token,
          method: "POST",
          body: { label: o.label.trim() },
        });
      } else if (before.find((b) => b.id === o.id)?.label !== o.label) {
        await apiFetch(`/options/${o.id}`, {
          token,
          method: "PATCH",
          body: { label: o.label.trim() },
        });
      }
    }
  }

  async function handleSubmit() {
    const problem = validateForm(title, questions);
    if (problem) {
      setError(problem);
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      if (isEdit) {
        await saveForm();
        navigate(`/forms/${formId}`);
      } else {
        navigate(`/forms/${await createForm()}`);
      }
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  }

  function addQuestion() {
    setQuestions((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        label: "",
        required: false,
        type: "", // unselected until the user picks a question type
        // Scale settings (strings so the user can type intermediate values)
        scaleMin: "1",
        scaleMax: "5",
        scaleMinLabel: "",
        scaleMaxLabel: "",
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

  // Deleted questions are removed on the server when the form is saved
  function deleteQuestion(id) {
    setQuestions((prev) => prev.filter((q) => q.id !== id));
  }

  // Move the question at index `from` to index `to`
  function reorderQuestions(from, to) {
    setQuestions((prev) => {
      if (from === to || from < 0 || to < 0 || from >= prev.length || to >= prev.length) {
        return prev;
      }
      const next = [...prev];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
  }

  // The copy is a new, unsaved question placed right after the original
  function copyQuestion(id) {
    setQuestions((prev) => {
      const i = prev.findIndex((q) => q.id === id);
      if (i < 0) return prev;
      const copy = {
        ...prev[i],
        id: crypto.randomUUID(),
        options: prev[i].options.map((o) => ({
          ...o,
          id: crypto.randomUUID(),
        })),
      };
      return [...prev.slice(0, i + 1), copy, ...prev.slice(i + 1)];
    });
  }

  if (loading) {
    return (
      <main className="page page-editor">
        <p className="hint">Loading form...</p>
      </main>
    );
  }

  // The form could not be loaded (not found, not yours, network)
  if (loadError) {
    return (
      <main className="page page-editor">
        <p className="field-error" role="alert">
          {loadError}
        </p>
      </main>
    );
  }

  // Read-only preview mode
  if (isViewing) {
    return (
      <>
        <FormTheme siteColor={siteColor} formColor={formColor}>
          <FormView
            title={title}
            description={description}
            questions={questions}
            onEdit={() => setIsViewing(false)}
          />
        </FormTheme>
        <EditorFooter isViewing onToggleView={() => setIsViewing(false)} />
      </>
    );
  }

  return (
    <>
      <FormTheme siteColor={siteColor} formColor={formColor}>
      <main className="page page-editor">
        <div className="editor-grid">
          {/* Editor Sidebar */}
          <aside className="editor-grid_side">
            <QuestionOutline
              questions={questions}
              onAdd={addQuestion}
              onDelete={deleteQuestion}
              onReorder={reorderQuestions}
            />
          </aside>

          {/* Form Header And Questions */}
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

          {/* Design Panel */}
          <aside className="editor-grid_side">
            <DesignPanel
              siteColor={siteColor}
              formColor={formColor}
              onSiteChange={setSiteColor}
              onFormChange={setFormColor}
            />
          </aside>
        </div>
      </main>
      </FormTheme>
      {/* Editor Action Bar */}
      <EditorFooter
        isViewing={false}
        onToggleView={() => setIsViewing(true)}
        onCreate={handleSubmit}
        submitLabel={isEdit ? "Save changes" : "Create form"}
        submitting={submitting}
        error={error}
      />
    </>
  );
}
