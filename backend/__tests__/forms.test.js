import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";

import app from "#app";
import db from "#db/client";
import { createResponse } from "#db/queries/response";
import { createAnswer } from "#db/queries/answer";
import { createAnswerOption } from "#db/queries/answer_option";

const USER1 = { email: "user1@example.com", password: "abc123" };
const USER2 = { email: "user2@example.com", password: "xyz321" };

let token1, token2;
const createdForms = []; // form ids to clean up

async function getToken(creds) {
  const res = await request(app).post("/users/login").send(creds);
  return res.text;
}

function call(method, path, body, token = token1) {
  const req = request(app)[method](path);
  if (token) req.set("Authorization", `Bearer ${token}`);
  return body === undefined ? req : req.send(body);
}

async function makeForm(title = "Test form", token = token1) {
  const res = await call("post", "/forms", { title }, token);
  createdForms.push(res.body.id);
  return res.body;
}

async function makeQuestion(formId, body) {
  const res = await call("post", `/forms/${formId}/questions`, body);
  return res.body;
}

beforeAll(async () => {
  await db.connect();
  token1 = await getToken(USER1);
  token2 = await getToken(USER2);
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

describe("authentication", () => {
  it.each([
    ["get", "/forms"],
    ["post", "/forms"],
    ["get", "/forms/1"],
    ["put", "/forms/1"],
    ["delete", "/forms/1"],
    ["get", "/forms/1/questions"],
    ["post", "/forms/1/questions"],
    ["post", "/forms/1/duplicate"],
    ["patch", "/forms/1/publish"],
    ["put", "/forms/1/questions/order"],
    ["get", "/forms/1/results"],
    ["get", "/forms/1/responses"],
    ["get", "/forms/1/responses/1"],
  ])("%s %s requires a token", async (method, path) => {
    const res = await call(method, path, undefined, null);
    expect(res.status).toBe(401);
  });

  it("rejects an invalid token", async () => {
    const res = await call("get", "/forms", undefined, "garbage");
    expect(res.status).toBe(401);
  });
});

describe("forms CRUD", () => {
  it("POST /forms creates a Draft form with 201", async () => {
    const res = await call("post", "/forms", {
      title: "  My form  ",
      description: "desc",
      site_bg_color: "blue",
      form_bg_color: "white",
    });
    createdForms.push(res.body.id);
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      title: "My form",
      description: "desc",
      site_bg_color: "blue",
      form_bg_color: "white",
      status: "Draft",
      published_at: null,
    });
  });

  it.each([
    [{}],
    [{ title: "   " }],
    [{ title: 5 }],
    [{ title: "ok", description: 5 }],
  ])("POST /forms rejects invalid body %j", async (body) => {
    const res = await call("post", "/forms", body);
    expect(res.status).toBe(400);
  });

  it("GET /forms returns only the user's forms", async () => {
    const mine = await makeForm("Mine");
    const theirs = await makeForm("Theirs", token2);
    const res = await call("get", "/forms");
    expect(res.status).toBe(200);
    const ids = res.body.map((f) => f.id);
    expect(ids).toContain(mine.id);
    expect(ids).not.toContain(theirs.id);
  });

  it("GET /forms/:id returns the form", async () => {
    const form = await makeForm();
    const res = await call("get", `/forms/${form.id}`);
    expect(res.status).toBe(200);
    expect(res.body.id).toBe(form.id);
  });

  it("PUT /forms/:id updates fields and status", async () => {
    const form = await makeForm();
    const res = await call("put", `/forms/${form.id}`, {
      title: "Renamed",
      description: "new",
      site_bg_color: "red",
      form_bg_color: "green",
      status: "Published",
    });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      title: "Renamed",
      description: "new",
      site_bg_color: "red",
      form_bg_color: "green",
      status: "Published",
    });
    expect(res.body.published_at).not.toBeNull();
  });

  it("PUT /forms/:id rejects a bad status", async () => {
    const form = await makeForm();
    const res = await call("put", `/forms/${form.id}`, {
      title: "x",
      status: "Nope",
    });
    expect(res.status).toBe(400);
  });

  it("DELETE /forms/:id returns 204 and removes the form", async () => {
    const form = await makeForm();
    const res = await call("delete", `/forms/${form.id}`);
    expect(res.status).toBe(204);
    expect((await call("get", `/forms/${form.id}`)).status).toBe(404);
  });

  it("DELETE cascades through questions, options and responses", async () => {
    const form = await makeForm();
    const q = await makeQuestion(form.id, {
      label: "Pick",
      question_type: "Multiple Choice",
      options: ["A", "B"],
    });
    const response = await createResponse(form.id);
    const answer = await createAnswer(response.id, q.id);
    await createAnswerOption(answer.id, q.options[0].id);

    const res = await call("delete", `/forms/${form.id}`);
    expect(res.status).toBe(204);
    const { rows } = await db.query(
      "SELECT 1 FROM response WHERE form_id = $1",
      [form.id],
    );
    expect(rows).toHaveLength(0);
  });
});

describe("not found / ownership", () => {
  it.each([
    ["get", "/forms/999999"],
    ["put", "/forms/999999", { title: "x" }],
    ["delete", "/forms/999999"],
    ["get", "/forms/999999/questions"],
    ["post", "/forms/999999/questions", { label: "x", question_type: "Text Input" }],
    ["post", "/forms/999999/duplicate"],
    ["patch", "/forms/999999/publish"],
    ["put", "/forms/999999/questions/order", { order: [] }],
    ["get", "/forms/999999/results"],
    ["get", "/forms/999999/responses"],
    ["get", "/forms/999999/responses/1"],
  ])("%s %s returns 404", async (method, path, body) => {
    const res = await call(method, path, body);
    expect(res.status).toBe(404);
  });

  it("returns 400 (not 404) for an invalid body on a missing form", async () => {
    const res = await call("put", "/forms/999999", {});
    expect(res.status).toBe(400);
  });

  it("returns 400 for a non-numeric id", async () => {
    const res = await call("get", "/forms/abc");
    expect(res.status).toBe(400);
  });

  it("returns 403 for another user's form", async () => {
    const form = await makeForm("Private");
    for (const [method, path, body] of [
      ["get", `/forms/${form.id}`],
      ["put", `/forms/${form.id}`, { title: "x" }],
      ["delete", `/forms/${form.id}`],
      ["get", `/forms/${form.id}/questions`],
      ["post", `/forms/${form.id}/duplicate`],
      ["patch", `/forms/${form.id}/publish`],
      ["get", `/forms/${form.id}/results`],
      ["get", `/forms/${form.id}/responses`],
    ]) {
      const res = await call(method, path, body, token2);
      expect(res.status, `${method} ${path}`).toBe(403);
    }
  });
});

describe("questions", () => {
  it("POST creates questions with inline options and increasing sort_order", async () => {
    const form = await makeForm();
    const res = await call("post", `/forms/${form.id}/questions`, {
      label: "Favourite?",
      question_type: "Multiple Choice",
      is_required: true,
      options: ["Red", "Blue"],
    });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      label: "Favourite?",
      question_type: "Multiple Choice",
      is_required: true,
      sort_order: 1,
    });
    expect(res.body.options.map((o) => o.label)).toEqual(["Red", "Blue"]);

    const second = await makeQuestion(form.id, {
      label: "Why?",
      question_type: "Text Input",
    });
    expect(second.sort_order).toBe(2);
    expect(second.options).toEqual([]);
  });

  it.each([
    [{ question_type: "Text Input" }],
    [{ label: "x" }],
    [{ label: "x", question_type: "Bogus" }],
    [{ label: "x", question_type: "Text Input", options: ["a"] }],
    [{ label: "x", question_type: "Checkbox", options: [""] }],
    [{ label: "x", question_type: "Checkbox", options: "a" }],
    [{ label: "x", question_type: "Text Input", is_required: "yes" }],
  ])("POST rejects invalid body %j", async (body) => {
    const form = await makeForm();
    const res = await call("post", `/forms/${form.id}/questions`, body);
    expect(res.status).toBe(400);
  });

  it("GET returns questions in order", async () => {
    const form = await makeForm();
    await makeQuestion(form.id, { label: "One", question_type: "Text Input" });
    await makeQuestion(form.id, { label: "Two", question_type: "Text Input" });
    const res = await call("get", `/forms/${form.id}/questions`);
    expect(res.status).toBe(200);
    expect(res.body.map((q) => q.label)).toEqual(["One", "Two"]);
  });

  it("PUT /questions/order reorders", async () => {
    const form = await makeForm();
    const a = await makeQuestion(form.id, { label: "A", question_type: "Text Input" });
    const b = await makeQuestion(form.id, { label: "B", question_type: "Text Input" });
    const c = await makeQuestion(form.id, { label: "C", question_type: "Text Input" });
    const res = await call("put", `/forms/${form.id}/questions/order`, {
      order: [c.id, a.id, b.id],
    });
    expect(res.status).toBe(200);
    expect(res.body.map((q) => q.label)).toEqual(["C", "A", "B"]);
  });

  it.each([
    [{}],
    [{ order: "x" }],
    [{ order: ["a"] }],
  ])("PUT /questions/order rejects %j", async (body) => {
    const form = await makeForm();
    const res = await call("put", `/forms/${form.id}/questions/order`, body);
    expect(res.status).toBe(400);
  });

  it("PUT /questions/order rejects missing, duplicate or foreign ids", async () => {
    const form = await makeForm();
    const a = await makeQuestion(form.id, { label: "A", question_type: "Text Input" });
    const b = await makeQuestion(form.id, { label: "B", question_type: "Text Input" });
    for (const order of [[a.id], [a.id, a.id], [a.id, b.id, 999999]]) {
      const res = await call("put", `/forms/${form.id}/questions/order`, { order });
      expect(res.status).toBe(400);
    }
  });
});

describe("publish and duplicate", () => {
  it("PATCH /publish toggles Draft and Published", async () => {
    const form = await makeForm();
    const published = await call("patch", `/forms/${form.id}/publish`);
    expect(published.status).toBe(200);
    expect(published.body.status).toBe("Published");
    expect(published.body.published_at).not.toBeNull();

    const draft = await call("patch", `/forms/${form.id}/publish`);
    expect(draft.body.status).toBe("Draft");
    expect(draft.body.published_at).toBeNull();
  });

  it("POST /duplicate copies form, questions and options but not responses", async () => {
    const form = await makeForm("Original");
    await call("put", `/forms/${form.id}`, {
      title: "Original",
      site_bg_color: "blue",
      status: "Published",
    });
    const q = await makeQuestion(form.id, {
      label: "Pick",
      question_type: "Dropdown",
      options: ["X", "Y"],
    });
    await createResponse(form.id);

    const res = await call("post", `/forms/${form.id}/duplicate`);
    createdForms.push(res.body.id);
    expect(res.status).toBe(201);
    expect(res.body.id).not.toBe(form.id);
    expect(res.body).toMatchObject({
      title: "Copy of Original",
      status: "Draft",
      site_bg_color: "blue",
      response_count: 0,
    });

    const questions = await call("get", `/forms/${res.body.id}/questions`);
    expect(questions.body).toHaveLength(1);
    expect(questions.body[0]).toMatchObject({ label: "Pick", sort_order: 1 });
    expect(questions.body[0].id).not.toBe(q.id);
    expect(questions.body[0].options.map((o) => o.label)).toEqual(["X", "Y"]);
  });
});

describe("responses and results", () => {
  let form, choice, scale, text;

  beforeAll(async () => {
    form = await makeForm("Results");
    choice = await makeQuestion(form.id, {
      label: "Choice",
      question_type: "Multiple Choice",
      options: ["A", "B"],
    });
    scale = await makeQuestion(form.id, {
      label: "Scale",
      question_type: "Scale",
      scale_min: 1,
      scale_max: 5,
    });
    text = await makeQuestion(form.id, {
      label: "Text",
      question_type: "Text Input",
    });

    const answers = [
      { option: choice.options[0].id, number: 2, text: "hello" },
      { option: choice.options[0].id, number: 4, text: "world" },
      { option: choice.options[1].id, number: 5, text: "!" },
    ];
    for (const a of answers) {
      const r = await createResponse(form.id);
      const ca = await createAnswer(r.id, choice.id);
      await createAnswerOption(ca.id, a.option);
      await createAnswer(r.id, scale.id, { number: a.number });
      await createAnswer(r.id, text.id, { text: a.text });
    }
  });

  it("GET /results aggregates per question", async () => {
    const res = await call("get", `/forms/${form.id}/results`);
    expect(res.status).toBe(200);
    expect(res.body.total_responses).toBe(3);
    const [c, s, t] = res.body.questions;
    expect(c.options.map((o) => [o.label, o.count])).toEqual([
      ["A", 2],
      ["B", 1],
    ]);
    expect(s).toMatchObject({ min: 2, max: 5, total_answers: 3 });
    expect(s.average).toBeCloseTo(11 / 3);
    expect(s.distribution).toEqual({ 2: 1, 4: 1, 5: 1 });
    expect(t.values.sort()).toEqual(["!", "hello", "world"]);
  });

  it("GET /results works for a form with no responses", async () => {
    const empty = await makeForm("Empty");
    await makeQuestion(empty.id, { label: "S", question_type: "Scale" });
    const res = await call("get", `/forms/${empty.id}/results`);
    expect(res.status).toBe(200);
    expect(res.body.total_responses).toBe(0);
    expect(res.body.questions[0]).toMatchObject({ average: null, total_answers: 0 });
  });

  it("GET /responses lists all responses with answers", async () => {
    const res = await call("get", `/forms/${form.id}/responses`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(3);
    expect(res.body[0].answers).toHaveLength(3);
  });

  it("GET /responses/:responseId returns one response", async () => {
    const list = await call("get", `/forms/${form.id}/responses`);
    const id = list.body[0].id;
    const res = await call("get", `/forms/${form.id}/responses/${id}`);
    expect(res.status).toBe(200);
    expect(res.body.id).toBe(id);
    const choiceAnswer = res.body.answers.find((a) => a.question_id === choice.id);
    expect(choiceAnswer.options).toHaveLength(1);
  });

  it("GET /responses/:responseId is 404 for a response of another form", async () => {
    const other = await makeForm("Other");
    const list = await call("get", `/forms/${form.id}/responses`);
    const res = await call("get", `/forms/${other.id}/responses/${list.body[0].id}`);
    expect(res.status).toBe(404);
  });
});
