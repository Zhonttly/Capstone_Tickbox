/** Question types (mirrors backend/db/seed.js; to be fetched from the API later) */
export const QUESTION_TYPES = [
  "Multiple Choice",
  "Dropdown",
  "Checkbox",
  "Text Input",
  "Calendar",
  "Scale",
];

/** Short explanation of each question type, shown on the question card */
export const QUESTION_TYPE_DESCRIPTIONS = {
  "Multiple Choice": "Respondents pick exactly one option from a list.",
  Dropdown: "Respondents pick one option from a compact dropdown menu.",
  Checkbox: "Respondents can select one or more options.",
  "Text Input": "Respondents type a free-form written answer.",
  Calendar: "Respondents choose a date from a calendar picker.",
  Scale: "Respondents rate on a numeric scale.",
};

/** True if the string is a whole number such as "3", "-2" or "0" */
export const isIntegerString = (s) => /^-?\d+$/.test(String(s ?? "").trim());

/** Parsed scale bounds; valid only when both are integers and min < max */
export function getScaleRange(question) {
  const minOk = isIntegerString(question.scaleMin);
  const maxOk = isIntegerString(question.scaleMax);
  const min = minOk ? parseInt(question.scaleMin, 10) : null;
  const max = maxOk ? parseInt(question.scaleMax, 10) : null;
  return { min, max, minOk, maxOk, valid: minOk && maxOk && min < max };
}

/** Types whose body is an editable list of options */
export const OPTION_TYPES = ["Multiple Choice", "Dropdown", "Checkbox"];
