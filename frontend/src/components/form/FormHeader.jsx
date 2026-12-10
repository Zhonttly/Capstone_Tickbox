import "./form.css";

// Form name and description inputs
export default function FormHeader({
  title,
  description,
  onTitleChange,
  onDescriptionChange,
}) {
  return (
    <section className="card card-accent form-header">
      <input
        type="text"
        className="input input-ghost input-title"
        placeholder="Untitled form"
        aria-label="Form name"
        value={title}
        onChange={(e) => onTitleChange(e.target.value)}
      />
      <input
        type="text"
        className="input input-ghost"
        placeholder="Form description"
        aria-label="Form description"
        value={description}
        onChange={(e) => onDescriptionChange(e.target.value)}
      />
    </section>
  );
}
