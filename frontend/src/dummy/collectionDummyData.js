/**
 * TEMPORARY: delete this file once the Collection page is wired to the backend.
 * Shapes mirror the backend (snake_case) so the page needs no render changes.
 */

const NAMES = [
  "Avery Johnson",
  "Maya Patel",
  "Liam Chen",
  "Sofia Martinez",
  "Noah Williams",
  "Priya Sharma",
  "Ethan Brooks",
  "Isabella Rossi",
  "Lucas Kim",
  "Hannah Schmidt",
  "Omar Haddad",
  "Chloe Dubois",
  "Mateo Silva",
  "Zoe Anderson",
  "Daniel Okafor",
];

// Tallies are explicit so the counts match the spec exactly (each totals 15)
const TEAMS = [
  ...Array(7).fill("Design"),
  ...Array(5).fill("Engineering"),
  ...Array(3).fill("Operations"),
];

const RATINGS = [
  ...Array(1).fill(1),
  ...Array(1).fill(3),
  ...Array(1).fill(5),
  ...Array(2).fill(6),
  ...Array(4).fill(7),
  ...Array(3).fill(8),
  ...Array(2).fill(9),
  ...Array(1).fill(10),
];

const form1Questions = [
  {
    id: 101,
    label: "Full name",
    question_type: "Text Input",
    is_required: true,
    options: [],
  },
  {
    id: 102,
    label: "Which team are you on?",
    question_type: "Dropdown",
    is_required: true,
    options: [
      { id: 1021, label: "Design", sort_order: 0 },
      { id: 1022, label: "Engineering", sort_order: 1 },
      { id: 1023, label: "Operations", sort_order: 2 },
    ],
  },
  {
    id: 103,
    label: "How was your experience?",
    question_type: "Scale",
    is_required: true,
    scale_min: 1,
    scale_max: 10,
    low_label: "Poor",
    high_label: "Excellent",
    options: [],
  },
  {
    id: 104,
    label: "Preferred session format?",
    question_type: "Multiple Choice",
    is_required: false,
    options: [
      { id: 1041, label: "In person", sort_order: 0 },
      { id: 1042, label: "Remote", sort_order: 1 },
      { id: 1043, label: "Hybrid", sort_order: 2 },
      { id: 1044, label: "No preference", sort_order: 3 },
    ],
  },
  {
    id: 105,
    label: "Which topics interest you?",
    question_type: "Checkbox",
    is_required: false,
    options: [
      { id: 1051, label: "Design systems", sort_order: 0 },
      { id: 1052, label: "Accessibility", sort_order: 1 },
      { id: 1053, label: "Performance", sort_order: 2 },
      { id: 1054, label: "Testing", sort_order: 3 },
    ],
  },
  {
    id: 106,
    label: "Preferred start date?",
    question_type: "Calendar",
    is_required: false,
    options: [],
  },
];

const TOPICS = [
  ["Design systems", "Accessibility"],
  ["Performance"],
  ["Design systems", "Testing"],
  ["Accessibility", "Performance", "Testing"],
  ["Design systems"],
  ["Performance", "Testing"],
  ["Accessibility"],
  ["Design systems", "Performance"],
  ["Testing"],
  ["Design systems", "Accessibility", "Performance"],
  ["Performance"],
  ["Accessibility", "Testing"],
  ["Design systems"],
  ["Performance", "Testing"],
  ["Accessibility", "Performance"],
];

const START_DATES = [
  "2027-01-12",
  "2027-01-05",
  "2027-01-19",
  "2027-02-02",
  "2027-01-05",
  "2027-01-26",
  "2027-02-09",
  "2027-01-12",
  "2027-02-16",
  "2027-01-19",
  "2027-03-02",
  "2027-01-05",
  "2027-02-23",
  "2027-01-12",
  "2027-03-09",
];

const FORMATS = [
  ...Array(6).fill("In person"),
  ...Array(2).fill("Remote"),
  ...Array(5).fill("Hybrid"),
  ...Array(2).fill("No preference"),
];

// Deliberately out of order so the date sort is visible
const SUBMITTED_AT = [
  "2026-11-04T14:20:00Z",
  "2026-10-28T09:05:00Z",
  "2026-11-06T16:45:00Z",
  "2026-10-30T11:30:00Z",
  "2026-11-01T08:15:00Z",
  "2026-11-07T13:00:00Z",
  "2026-10-27T17:40:00Z",
  "2026-11-03T10:10:00Z",
  "2026-11-05T15:25:00Z",
  "2026-10-29T12:50:00Z",
  "2026-11-02T09:35:00Z",
  "2026-11-08T08:00:00Z",
  "2026-10-31T18:20:00Z",
  "2026-11-06T07:45:00Z",
  "2026-11-01T19:05:00Z",
];

const form1Responses = NAMES.map((name, i) => ({
  id: 1000 + i,
  submitted_at: SUBMITTED_AT[i], // TEMP: the real API supplies this field
  answers: {
    101: name,
    102: TEAMS[i],
    103: RATINGS[i],
    104: FORMATS[i],
    105: TOPICS[i],
    106: START_DATES[i],
  },
}));

export const DUMMY_FORMS = [
  {
    id: 1,
    title: "Test Form 1",
    updated_at: "2026-11-08T12:00:00Z",
    question_count: form1Questions.length,
    response_count: form1Responses.length,
    questions: form1Questions,
    responses: form1Responses,
  },
  {
    // Questions/responses intentionally empty; only the summary counts are set
    id: 2,
    title: "Test Form 2",
    updated_at: "2026-11-02T12:00:00Z",
    question_count: 2,
    response_count: 6,
    questions: [],
    responses: [],
  },
];
