/** Preview of a free-text answer field */
export default function TextInputPreview() {
  return (
    <input
      type="text"
      className="input input--ghost"
      placeholder="Answer text goes here"
      aria-label="Answer preview"
      readOnly
    />
  );
}
