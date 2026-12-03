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

/** Types whose body is an editable list of options */
export const OPTION_TYPES = ["Multiple Choice", "Dropdown", "Checkbox"];
