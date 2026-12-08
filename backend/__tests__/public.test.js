import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";

import app from "#app";
import db from "#db/client";

const USER1 = { email: "user1@example.com", password: "abc123" };

let token1;
let published; // published form
let draft; // draft form
let other; // another published form (for cross-form checks)
let q; // question fixtures of the published form, keyed by name
const createdForms = [];

async function getToken(creds) {
  const res = await request(app).post("/users/login").send(creds);
  return res.text;
}

function call(method, path, body, token = null) {
  const req = request(app)[method](path);
  if (token) req.set("Authorization", `Bearer ${token}`);
  return body === undefined ? req : req.send(body);
}

const authed = (method, path, body) => call(method, path, body, token1);

async function makeForm(title) {
  const res = await authed("post", "/forms", { title });
  createdForms.push(res.body.id);
  return res.body;
}

async function makeQuestion(formId, body) {
  const res = await authed("post", `/forms/${formId}/questions`, body);
  return res.body;
}

const submit = (formId, body) =>
  call("post", `/public/forms/${formId}/responses`, body);

async function countResponses(formId) {
  const { rows } = await db.query(
    "SELECT COUNT(*)::int AS n FROM response WHERE form_id = $1",
    [formId],
  );
  return rows[0].n;
}

// Answers that satisfy every required question
const validAnswers = () => [
  { question_id: q.text.id, value: "Hello" },
  { question_id: q.scale.id, value: 4 },
  { question_id: q.choice.id, value: q.choice.options[0].id },
];

beforeAll(async () => {
  await db.connect();
  token1 = await getToken(USER1);

  published = await makeForm("Public form");
  q = {};
  q.text = await makeQuestion(published.id, {
    label: "Name",
    question_type: "Text Input",
    is_required: true,
  });
  q.scale = await makeQuestion(published.id, {
    label: "Rating",
    question_type: "Scale",
    is_required: true,
    scale_min: 1,
    scale_max: 5,
  });
  q.choice = await makeQuestion(published.id, {
    label: "Pick one",
    question_type: "Multiple Choice",
    is_required: true,
    options: ["Yes", "No"],
  });
  q.date = await makeQuestion(published.id, {
    label: "When",
    question_type: "Calendar",
  });
  q.checks = await makeQuestion(published.id, {
    label: "Pick many",
    question_type: "Checkbox",
    options: ["A", "B", "C"],
  });
  await authed("patch", `/forms/${published.id}/publish`);

  draft = await makeForm("Draft form");
  await makeQuestion(draft.id, {
    label: "Draft Q",
    question_type: "Text Input",
  });

  other = await makeForm("Other public form");
  q.otherText = await makeQuestion(other.id, {
    label: "Other Q",
    question_type: "Text Input",
    options: undefined,
  });
  q.otherChoice = await makeQuestion(other.id, {
    label: "Other choice",
    question_type: "Dropdown",
    options: ["X"],
  });
  await authed("patch", `/forms/${other.id}/publish`);
});

afterAll(async () => {
  for (const id of createdForms) {
    await db.query(
      `DELETE FROM answer_option WHERE answer_id IN
         (SELECT a.id FROM answer a JOIN response r ON r.id = a.response_id WHERE r.form_id = $1)`,
      [id],
    );
    await db.query(
      "DELETE FROM answer WHERE response_id IN (SELECT id FROM response WHERE form_id = $1)",
      [id],
    );
    await db.query("DELETE FROM response WHERE form_id = $1", [id]);
    await db.query(
      "DELETE FROM question_option WHERE question_id IN (SELECT id FROM question WHERE form_id = $1)",
      [id],
    );
    await db.query("DELETE FROM question WHERE form_id = $1", [id]);
    await db.query("DELETE FROM form WHERE id = $1", [id]);
  }
  await db.end();
});

describe("GET /public/forms/:id", () => {
  it("returns a published form with questions and options, without a token", async () => {
    const res = await call("get", `/public/forms/${published.id}`);
    expect(res.status).toBe(200);
    expect(res.body.id).toBe(published.id);
    expect(res.body.title).toBe("Public form");
    expect(res.body.status).toBe("Published");
    expect(res.body.questions.map((x) => x.label)).toEqual([
      "Name",
      "Rating",
      "Pick one",
      "When",
      "Pick many",
    ]);
    const choice = res.body.questions.find((x) => x.id === q.choice.id);
    expect(choice.question_type).toBe("Multiple Choice");
    expect(choice.options.map((o) => o.label)).toEqual(["Yes", "No"]);
    const scale = res.body.questions.find((x) => x.id === q.scale.id);
    expect(scale).toMatchObject({ scale_min: 1, scale_max: 5 });
  });

  it("also works with a valid token", async () => {
    const res = await call("get", `/public/forms/${published.id}`, undefined, token1);
    expect(res.status).toBe(200);
  });

  it("does not expose the owner", async () => {
    const res = await call("get", `/public/forms/${published.id}`);
    expect(res.body).not.toHaveProperty("owner_user_id");
    expect(JSON.stringify(res.body)).not.toContain("owner_user_id");
    expect(res.body).not.toHaveProperty("created_by");
  });

  it("returns 404 for a form that does not exist", async () => {
    expect((await call("get", "/public/forms/999999")).status).toBe(404);
  });

  it("returns 404 for a Draft form", async () => {
    expect((await call("get", `/public/forms/${draft.id}`)).status).toBe(404);
  });

  it("returns 400 for a non-numeric id", async () => {
    expect((await call("get", "/public/forms/abc")).status).toBe(400);
  });
});

describe("POST /public/forms/:id/responses - success", () => {
  it("creates a response with all answers and returns 201", async () => {
    const before = await countResponses(published.id);
    const res = await submit(published.id, {
      answers: [
        { question_id: q.text.id, value: "  Alice  " },
        { question_id: q.scale.id, value: 5 },
        { question_id: q.choice.id, value: q.choice.options[1].id },
        { question_id: q.date.id, value: "2026-03-14" },
        {
          question_id: q.checks.id,
          value: [q.checks.options[0].id, q.checks.options[2].id],
        },
      ],
    });
    expect(res.status).toBe(201);
    expect(res.body.form_id).toBe(published.id);
    expect(res.body.answers).toHaveLength(5);

    const byQ = Object.fromEntries(res.body.answers.map((a) => [a.question_id, a]));
    expect(byQ[q.text.id].text_value).toBe("Alice");
    expect(byQ[q.scale.id].number_value).toBe(5);
    expect(byQ[q.choice.id].options.map((o) => o.label)).toEqual(["No"]);
    expect(byQ[q.date.id].date_value).toBeTruthy();
    expect(byQ[q.checks.id].options.map((o) => o.label)).toEqual(["A", "C"]);

    expect(await countResponses(published.id)).toBe(before + 1);
    const { rows } = await db.query(
      `SELECT COUNT(*)::int AS n FROM answer_option ao
       JOIN answer a ON a.id = ao.answer_id WHERE a.response_id = $1`,
      [res.body.id],
    );
    expect(rows[0].n).toBe(3);
  });

  it("accepts a response with only the required questions answered", async () => {
    const res = await submit(published.id, { answers: validAnswers() });
    expect(res.status).toBe(201);
    expect(res.body.answers).toHaveLength(3);
  });

  it("ignores blank answers to optional questions", async () => {
    const res = await submit(published.id, {
      answers: [
        ...validAnswers(),
        { question_id: q.date.id, value: "" },
        { question_id: q.checks.id, value: [] },
      ],
    });
    expect(res.status).toBe(201);
    expect(res.body.answers).toHaveLength(3);
  });

  it("shows up for the owner in /forms/:id/responses and /results", async () => {
    const created = await submit(published.id, { answers: validAnswers() });
    const list = await authed("get", `/forms/${published.id}/responses`);
    expect(list.body.map((r) => r.id)).toContain(created.body.id);
    const results = await authed("get", `/forms/${published.id}/results`);
    expect(results.body.total_responses).toBeGreaterThan(0);
  });
});

describe("POST /public/forms/:id/responses - not found", () => {
  it("returns 404 for a form that does not exist", async () => {
    const res = await submit(999999, { answers: [] });
    expect(res.status).toBe(404);
  });

  it("returns 404 for a Draft form and creates nothing", async () => {
    const res = await submit(draft.id, { answers: [] });
    expect(res.status).toBe(404);
    expect(await countResponses(draft.id)).toBe(0);
  });

  it("returns 400 for a non-numeric id", async () => {
    expect((await submit("abc", { answers: [] })).status).toBe(400);
  });
});

describe("POST /public/forms/:id/responses - missing answers", () => {
  it.each([
    ["no body", undefined],
    ["empty body", {}],
    ["answers not an array", { answers: "nope" }],
    ["empty answers array", { answers: [] }],
  ])("returns 400 for %s and creates nothing", async (_name, body) => {
    const before = await countResponses(published.id);
    const res = await submit(published.id, body);
    expect(res.status).toBe(400);
    expect(await countResponses(published.id)).toBe(before);
  });

  it("returns 400 naming the required question that was omitted", async () => {
    const before = await countResponses(published.id);
    const answers = validAnswers().filter((a) => a.question_id !== q.scale.id);
    const res = await submit(published.id, { answers });
    expect(res.status).toBe(400);
    expect(res.text).toContain(String(q.scale.id));
    expect(await countResponses(published.id)).toBe(before);
  });

  it.each([
    ["a blank text value", () => ({ question_id: q.text.id, value: "   " })],
    ["a null scale value", () => ({ question_id: q.scale.id, value: null })],
    ["a null choice value", () => ({ question_id: q.choice.id, value: null })],
  ])("returns 400 when a required question has %s", async (_name, make) => {
    const before = await countResponses(published.id);
    const item = make();
    const answers = validAnswers().map((a) =>
      a.question_id === item.question_id ? item : a,
    );
    const res = await submit(published.id, { answers });
    expect(res.status).toBe(400);
    expect(await countResponses(published.id)).toBe(before);
  });
});

describe("POST /public/forms/:id/responses - invalid answers", () => {
  const withExtra = (extra) => ({ answers: [...validAnswers(), ...extra] });

  it.each([
    ["an unknown question id", () => ({ question_id: 999999, value: "x" })],
    [
      "a question from another form",
      () => ({ question_id: q.otherText.id, value: "x" }),
    ],
    ["a non-integer question id", () => ({ question_id: "1", value: "x" })],
    ["a non-integer scale value", () => ({ question_id: q.scale.id, value: 2.5 })],
    ["a scale value above the max", () => ({ question_id: q.scale.id, value: 6 })],
    ["a scale value below the min", () => ({ question_id: q.scale.id, value: 0 })],
    ["a non-string text value", () => ({ question_id: q.text.id, value: 7 })],
    ["a malformed date", () => ({ question_id: q.date.id, value: "03/14/2026" })],
    ["an impossible date", () => ({ question_id: q.date.id, value: "2026-02-31" })],
    [
      "an option from another question",
      () => ({ question_id: q.choice.id, value: q.otherChoice.options[0].id }),
    ],
    [
      "an array for a single-choice question",
      () => ({ question_id: q.choice.id, value: [q.choice.options[0].id] }),
    ],
    [
      "a non-array checkbox value",
      () => ({ question_id: q.checks.id, value: q.checks.options[0].id }),
    ],
    [
      "duplicate checkbox options",
      () => ({
        question_id: q.checks.id,
        value: [q.checks.options[0].id, q.checks.options[0].id],
      }),
    ],
    [
      "a checkbox option from another question",
      () => ({ question_id: q.checks.id, value: [q.otherChoice.options[0].id] }),
    ],
  ])("returns 400 for %s and creates nothing", async (_name, make) => {
    const item = make();
    // Replace the valid answer for the same question, if there is one
    const base = validAnswers().filter((a) => a.question_id !== item.question_id);
    const before = await countResponses(published.id);
    const res = await submit(published.id, { answers: [...base, item] });
    expect(res.status).toBe(400);
    expect(await countResponses(published.id)).toBe(before);
  });

  it("returns 400 when the same question is answered twice", async () => {
    const before = await countResponses(published.id);
    const res = await submit(
      published.id,
      withExtra([{ question_id: q.text.id, value: "again" }]),
    );
    expect(res.status).toBe(400);
    expect(await countResponses(published.id)).toBe(before);
  });

  it("does not leave partial answers behind after a rejected submission", async () => {
    const { rows: before } = await db.query(
      "SELECT COUNT(*)::int AS n FROM answer a JOIN response r ON r.id = a.response_id WHERE r.form_id = $1",
      [published.id],
    );
    await submit(
      published.id,
      withExtra([{ question_id: q.scale.id, value: 99 }]),
    );
    const { rows: after } = await db.query(
      "SELECT COUNT(*)::int AS n FROM answer a JOIN response r ON r.id = a.response_id WHERE r.form_id = $1",
      [published.id],
    );
    expect(after[0].n).toBe(before[0].n);
  });
});
