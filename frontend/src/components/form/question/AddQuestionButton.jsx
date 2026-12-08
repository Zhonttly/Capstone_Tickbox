/** Button that inserts a new blank question */
export default function AddQuestionButton({ onClick }) {
  return (
    <button type="button" className="btn btn--dashed btn--block" onClick={onClick}>
      <span className="material-symbols-outlined" aria-hidden="true">add</span>
      Add question
    </button>
  );
}
