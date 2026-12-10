import { apiFetch } from "../../api/client.js";

// ---- Fetching ----

export const fetchForms = (token) => apiFetch("/forms", { token });

// Everything the page needs to show one form: its questions, individual
// responses (normalized) and the server-side aggregates, keyed by question id.
export async function fetchFormDetail(formId, token) {
  const [questions, responses, results] = await Promise.all([
    apiFetch(`/forms/${formId}/questions`, { token }),
    apiFetch(`/forms/${formId}/responses`, { token }),
    apiFetch(`/forms/${formId}/results`, { token }),
  ]);
  const resultsByQuestion = {};
  for (const r of results.questions ?? []) resultsByQuestion[r.question_id] = r;
  return {
    questions,
    responses: responses.map(normalizeResponse),
    results: resultsByQuestion,
  };
}

// ---- Normalizing ----

// date_value may come back as "YYYY-MM-DD" or as an ISO timestamp for local midnight.
const toDateString = (value) => {
  if (!value) return undefined;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return undefined;
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

// One API answer -> the value RespondentQuestion expects.
const answerValue = (a) => {
  if (a.options?.length) {
    // Checkbox answers are arrays of option ids; single-choice answers are one id.
    return { ids: a.options.map((o) => o.id) };
  }
  if (a.text_value != null) return a.text_value;
  if (a.number_value != null) return a.number_value;
  if (a.date_value != null) return toDateString(a.date_value);
  return undefined;
};

// Adds `answersByQuestion` ({ [questionId]: raw value }) to an API response.
export const normalizeResponse = (response) => {
  const answersByQuestion = {};
  for (const a of response.answers ?? []) {
    answersByQuestion[a.question_id] = answerValue(a);
  }
  return { ...response, answersByQuestion };
};

// Value for RespondentQuestion, given the question type.
export const respondentValue = (question, raw) => {
  if (raw == null) return undefined;
  if (raw.ids) {
    return question.type === "Checkbox" ? raw.ids : raw.ids[0];
  }
  return raw;
};

// ---- Chart data  ----

const formatDate = (iso) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

export const textValues = (result) =>
  (result?.values ?? []).filter((v) => v != null && String(v).trim() !== "");

// Dates oldest first, formatted like "Nov 8, 2026".
export const dateValues = (result) =>
  (result?.values ?? [])
    .map(toDateString)
    .filter(Boolean)
    .sort()
    .map(formatDate);

export const choiceCounts = (result) => {
  const options = result?.options ?? [];
  const total = options.reduce((sum, o) => sum + o.count, 0);
  return {
    total,
    items: options.map((o) => ({
      id: o.id,
      label: o.label,
      count: o.count,
      pct: total ? (o.count / total) * 100 : 0,
    })),
  };
};

export const checkboxCounts = (result) => {
  const bars = (result?.options ?? []).map((o) => ({
    label: o.label,
    count: o.count,
  }));
  return { bars, total: bars.reduce((sum, b) => sum + b.count, 0) };
};

export const scaleStats = (question, result) => {
  const min = question.scale_min ?? 1;
  const max = question.scale_max ?? 5;
  const distribution = result?.distribution ?? {};
  const counts = Array.from({ length: max - min + 1 }, (_, i) =>
    Number(distribution[min + i] ?? 0),
  );
  const total = counts.reduce((sum, c) => sum + c, 0);
  const average = Number(result?.average ?? 0);
  const mode = min + counts.indexOf(Math.max(...counts));
  return {
    total,
    bars: counts.map((count, i) => ({ label: String(min + i), count })),
    footer: [`Average ${average.toFixed(1)}`, `Most common ${mode}`],
  };
};
