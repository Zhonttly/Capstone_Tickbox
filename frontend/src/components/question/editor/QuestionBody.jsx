import { OPTION_TYPES } from "./questionTypes.js";
import OptionList from "./OptionList.jsx";
import TextInputPreview from "../TextInputPreview.jsx";
import CalendarPreview from "./CalendarPreview.jsx";
import ScaleEditor from "./ScaleEditor.jsx";

/** Type-specific body of a question card */
export default function QuestionBody({ question, onChange }) {
  if (OPTION_TYPES.includes(question.type)) {
    return (
      <OptionList
        options={question.options}
        onChange={(options) => onChange(question.id, { options })}
      />
    );
  }
  if (question.type === "Text Input") return <TextInputPreview />;
  if (question.type === "Calendar") return <CalendarPreview />;
  if (question.type === "Scale") {
    return <ScaleEditor question={question} onChange={onChange} />;
  }
  return null;
}
