import { OPTION_TYPES, getScaleRange } from "./questionTypes.js";

/** Local (unsaved) ids are uuid strings; server ids are numbers */
export const isLocalId = (id) => typeof id === "string";

/** Options with a non-blank label */
export const filledOptions = (q) =>
  (q.options || []).filter((o) => o.label.trim() !== "");

/** Editor question -> backend payload (null fields are dropped on create) */
export function toApiQuestion(q, { forCreate = false } = {}) {
  const isScale = q.type === "Scale";
  const { min, max } = getScaleRange(q);
  const payload = {
    label: q.label.trim(),
    question_type: q.type,
    is_required: !!q.required,
    scale_min: isScale ? min : null,
    scale_max: isScale ? max : null,
    low_label: isScale ? q.scaleMinLabel.trim() || null : null,
    high_label: isScale ? q.scaleMaxLabel.trim() || null : null,
  };
  if (forCreate) {
    for (const k of Object.keys(payload)) {
      if (payload[k] === null) delete payload[k];
    }
    if (OPTION_TYPES.includes(q.type)) {
      payload.options = filledOptions(q).map((o) => o.label.trim());
    }
  }
  return payload;
}

/** Backend question -> editor question */
export function fromApiQuestion(q) {
  return {
    id: q.id,
    label: q.label ?? "",
    required: !!q.is_required,
    type: q.question_type ?? "",
    scaleMin: String(q.scale_min ?? "1"),
    scaleMax: String(q.scale_max ?? "5"),
    scaleMinLabel: q.low_label ?? "",
    scaleMaxLabel: q.high_label ?? "",
    options: [...(q.options || [])]
      .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
      .map((o) => ({ id: o.id, label: o.label })),
  };
}

/** First problem that would make the backend reject the form, or null */
export function validateForm(title, questions) {
  if (!title.trim()) return "Give your form a title.";
  for (const [i, q] of questions.entries()) {
    const n = `Question ${i + 1}`;
    if (!q.label.trim()) return `${n} needs a label.`;
    if (!q.type) return `${n} needs a question type.`;
    if (q.type === "Scale" && !getScaleRange(q).valid)
      return `${n}: scale needs whole-number bounds with min less than max.`;
    if (OPTION_TYPES.includes(q.type) && filledOptions(q).length === 0)
      return `${n} needs at least one option.`;
  }
  return null;
}
