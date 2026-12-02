import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";

import app from "#app";
import db from "#db/client";
import { createQuestionOption } from "#db/queries/question_option";
import { createResponse } from "#db/queries/response";
import { createAnswer } from "#db/queries/answer";
import { createAnswerOption } from "#db/queries/answer_option";

const USER1 = { email: "user1@example.com", password: "abc123" };
const USER2 = { email: "user2@example.com", password: "xyz321" };

let token1, token2;
let user1Id, user2Id;
let formId; // a form owned by user1, shared by the tests
const createdForms = [];

async function getToken(creds) {
  const res = await request(app).post("/users/login").send(creds);
  return res.text;
}

function call(method, path, body, token = token1) {
  const req = request(app)[method](path);
  if (token) req.set("Authorization", `Bearer ${token}`);
  return body === undefined ? req : req.send(body);
}

async function makeQuestion(body = {}) {
  const res = await call("post", `/forms/${formId}/questions`, {
    label: "Fixture question",
    question_type: "Text Input",
    ...body,
  });
  return res.body;
}

async function getRow(id) {
  const { rows } = await db.query("SELECT * FROM question WHERE id = $1", [id]);
  return rows[0];
}

async function getOptionRows(questionId) {
  const { rows } = await db.query(
    "SELECT * FROM question_option WHERE question_id = $1 ORDER BY sort_order, id",
    [questionId],
  );
  return rows;
}

beforeAll(async () => {
  await db.connect();
  token1 = await getToken(USER1);
  token2 = await getToken(USER2);

  const { rows: users } = await db.query(
    "SELECT id, email FROM users WHERE email = ANY($1)",
    [[USER1.email, USER2.email]],
  );
  user1Id = users.find((u) => u.email === USER1.email).id;
  user2Id = users.find((u) => u.email === USER2.email).id;

  const res = await call("post", "/forms", { title: "Questions test form" });
  formId = res.body.id;
  createdForms.push(formId);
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
    ["patch", "/questions/1", { label: "x", question_type: "Text Input" }],
    ["delete", "/questions/1", undefined],
    ["get", "/questions/1/options", undefined],
    ["post", "/questions/1/options", { label: "x" }],
  ])("%s %s without a token returns 401", async (method, path, body) => {
    const res = await call(method, path, body, null);
    expect(res.status).toBe(401);
  });

  it("returns 401 for a malformed token and changes nothing", async () => {
    const q = await makeQuestion({ label: "Original" });
    const res = await call(
      "patch",
      `/questions/${q.id}`,
      { label: "Hacked", question_type: "Text Input" },
      "garbage",
    );
    expect(res.status).toBe(401);
    expect((await getRow(q.id)).label).toBe("Original");
    const del = await call("delete", `/questions/${q.id}`, undefined, "garbage");
    expect(del.status).toBe(401);
    expect(await getRow(q.id)).toBeDefined();
  });
});

describe("PATCH /questions/:id - success", () => {
  it("updates label, type and required status", async () => {
    const q = await makeQuestion({ label: "Before", is_required: false });
    const res = await call("patch", `/questions/${q.id}`, {
      label: "  After  ",
      question_type: "Dropdown",
      is_required: true,
    });
    expect(res.status).toBe(200);
    expect(res.body.id).toBe(q.id);
    expect(res.body.label).toBe("After");
    expect(res.body.question_type).toBe("Dropdown");
    expect(res.body.is_required).toBe(true);
    expect(res.body.options).toEqual([]);

    const row = await getRow(q.id);
    expect(row.label).toBe("After");
    expect(row.is_required).toBe(true);
    expect(row.updated_by).toBe(user1Id);
  });

  it("accepts a question type id", async () => {
    const q = await makeQuestion();
    const scale = await makeQuestion({ label: "S", question_type: "Scale" });
    const res = await call("patch", `/questions/${q.id}`, {
      label: "By id",
      question_type: scale.question_type_id,
    });
    expect(res.status).toBe(200);
    expect(res.body.question_type).toBe("Scale");
  });

  it("updates scale min/max and labels", async () => {
    const q = await makeQuestion({
      label: "Rate it",
      question_type: "Scale",
      scale_min: 1,
      scale_max: 5,
    });
    const res = await call("patch", `/questions/${q.id}`, {
      label: "Rate it",
      question_type: "Scale",
      scale_min: 0,
      scale_max: 10,
      low_label: "Awful",
      high_label: "Great",
    });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      scale_min: 0,
      scale_max: 10,
      low_label: "Awful",
      high_label: "Great",
    });
    const row = await getRow(q.id);
    expect(row.scale_min).toBe(0);
    expect(row.scale_max).toBe(10);
    expect(row.low_label).toBe("Awful");
    expect(row.high_label).toBe("Great");
  });

  it("keeps omitted optional fields and clears fields set to null", async () => {
    const q = await makeQuestion({
      label: "Keep",
      question_type: "Scale",
      is_required: true,
      scale_min: 1,
      scale_max: 7,
      low_label: "Low",
      high_label: "High",
    });
    const res = await call("patch", `/questions/${q.id}`, {
      label: "Keep 2",
      question_type: "Scale",
      high_label: null,
    });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      is_required: true,
      scale_min: 1,
      scale_max: 7,
      low_label: "Low",
      high_label: null,
    });
  });

  it("returns the question's options and leaves them unchanged", async () => {
    const q = await makeQuestion({
      question_type: "Multiple Choice",
      options: ["A", "B"],
    });
    const res = await call("patch", `/questions/${q.id}`, {
      label: "With options",
      question_type: "Multiple Choice",
    });
    expect(res.status).toBe(200);
    expect(res.body.options.map((o) => o.label)).toEqual(["A", "B"]);
  });

  it("does not change other questions or the form/sort order", async () => {
    const a = await makeQuestion({ label: "A" });
    const b = await makeQuestion({ label: "B" });
    await call("patch", `/questions/${a.id}`, {
      label: "A2",
      question_type: "Text Input",
    });
    expect((await getRow(b.id)).label).toBe("B");
    const rowA = await getRow(a.id);
    expect(rowA.form_id).toBe(formId);
    expect(rowA.sort_order).toBe(a.sort_order);
  });
});

describe("PATCH /questions/:id - invalid input", () => {
  it.each([
    ["empty body", {}],
    ["missing label", { question_type: "Text Input" }],
    ["missing question type", { label: "x" }],
    ["blank label", { label: "   ", question_type: "Text Input" }],
    ["non-string label", { label: 5, question_type: "Text Input" }],
    ["unknown question type", { label: "x", question_type: "Nope" }],
    ["unknown question type id", { label: "x", question_type: 999999 }],
    [
      "non-boolean is_required",
      { label: "x", question_type: "Text Input", is_required: "yes" },
    ],
    [
      "non-integer scale_min",
      { label: "x", question_type: "Scale", scale_min: 1.5 },
    ],
    [
      "non-integer scale_max",
      { label: "x", question_type: "Scale", scale_max: "ten" },
    ],
    ["non-string low_label", { label: "x", question_type: "Scale", low_label: 3 }],
    [
      "non-string high_label",
      { label: "x", question_type: "Scale", high_label: [] },
    ],
  ])("returns 400 for %s and changes nothing", async (_name, body) => {
    const q = await makeQuestion({ label: "Untouched" });
    const res = await call("patch", `/questions/${q.id}`, body);
    expect(res.status).toBe(400);
    const row = await getRow(q.id);
    expect(row.label).toBe("Untouched");
    expect(row.question_type_id).toBe(q.question_type_id);
  });

  it("returns 400 for a non-numeric id", async () => {
    const res = await call("patch", "/questions/abc", {
      label: "x",
      question_type: "Text Input",
    });
    expect(res.status).toBe(400);
  });
});

describe("not found / ownership", () => {
  it("PATCH returns 404 for a question that does not exist", async () => {
    const res = await call("patch", "/questions/999999", {
      label: "x",
      question_type: "Text Input",
    });
    expect(res.status).toBe(404);
  });

  it("PATCH with an empty body on a missing question returns 400 (validation first)", async () => {
    expect((await call("patch", "/questions/999999", {})).status).toBe(400);
  });

  it("DELETE returns 404 for a missing question", async () => {
    expect((await call("delete", "/questions/999999")).status).toBe(404);
  });

  it("GET options returns 404 for a missing question", async () => {
    expect((await call("get", "/questions/999999/options")).status).toBe(404);
  });

  it("POST option returns 404 for a missing question", async () => {
    const res = await call("post", "/questions/999999/options", { label: "x" });
    expect(res.status).toBe(404);
  });

  it("returns 400 for a non-numeric id on every route", async () => {
    expect((await call("delete", "/questions/abc")).status).toBe(400);
    expect((await call("get", "/questions/abc/options")).status).toBe(400);
    const res = await call("post", "/questions/abc/options", { label: "x" });
    expect(res.status).toBe(400);
  });

  it("returns 403 for another user's question and changes nothing", async () => {
    const q = await makeQuestion({
      label: "Mine",
      question_type: "Multiple Choice",
      options: ["Only"],
    });

    const patched = await call(
      "patch",
      `/questions/${q.id}`,
      { label: "Stolen", question_type: "Text Input" },
      token2,
    );
    const deleted = await call("delete", `/questions/${q.id}`, undefined, token2);
    const listed = await call("get", `/questions/${q.id}/options`, undefined, token2);
    const posted = await call(
      "post",
      `/questions/${q.id}/options`,
      { label: "Injected" },
      token2,
    );
    for (const res of [patched, deleted, listed, posted]) {
      expect(res.status).toBe(403);
    }

    const row = await getRow(q.id);
    expect(row.label).toBe("Mine");
    expect(row.question_type_id).toBe(q.question_type_id);
    expect((await getOptionRows(q.id)).map((o) => o.label)).toEqual(["Only"]);
    expect(user2Id).not.toBe(user1Id);
  });
});

describe("DELETE /questions/:id", () => {
  it("deletes the question with 204", async () => {
    const q = await makeQuestion();
    const res = await call("delete", `/questions/${q.id}`);
    expect(res.status).toBe(204);
    expect(await getRow(q.id)).toBeUndefined();
  });

  it("deletes the question's options but not other questions", async () => {
    const q = await makeQuestion({
      question_type: "Checkbox",
      options: ["A", "B"],
    });
    const other = await makeQuestion({
      question_type: "Checkbox",
      options: ["C"],
    });
    expect((await call("delete", `/questions/${q.id}`)).status).toBe(204);
    expect(await getOptionRows(q.id)).toEqual([]);
    expect(await getRow(other.id)).toBeDefined();
    expect(await getOptionRows(other.id)).toHaveLength(1);
  });

  it("deletes a question that has answers", async () => {
    const q = await makeQuestion({
      question_type: "Multiple Choice",
      options: ["Yes", "No"],
    });
    const [optYes] = await getOptionRows(q.id);
    const response = await createResponse(formId);
    const answer = await createAnswer(response.id, q.id, {});
    await createAnswerOption(answer.id, optYes.id);

    const res = await call("delete", `/questions/${q.id}`);
    expect(res.status).toBe(204);
    expect(await getRow(q.id)).toBeUndefined();
    const { rows } = await db.query(
      "SELECT 1 FROM answer WHERE question_id = $1",
      [q.id],
    );
    expect(rows).toHaveLength(0);
  });

  it("returns 404 the second time", async () => {
    const q = await makeQuestion();
    await call("delete", `/questions/${q.id}`);
    expect((await call("delete", `/questions/${q.id}`)).status).toBe(404);
  });
});

describe("GET /questions/:id/options", () => {
  it("returns the options in order", async () => {
    const q = await makeQuestion({
      question_type: "Dropdown",
      options: ["First", "Second", "Third"],
    });
    const res = await call("get", `/questions/${q.id}/options`);
    expect(res.status).toBe(200);
    expect(res.body.map((o) => o.label)).toEqual(["First", "Second", "Third"]);
    expect(res.body.every((o) => o.question_id === q.id)).toBe(true);
  });

  it("returns an empty array when the question has no options", async () => {
    const q = await makeQuestion();
    const res = await call("get", `/questions/${q.id}/options`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it("only returns options of the requested question", async () => {
    const a = await makeQuestion({ question_type: "Dropdown", options: ["A1"] });
    await makeQuestion({ question_type: "Dropdown", options: ["B1"] });
    const res = await call("get", `/questions/${a.id}/options`);
    expect(res.body.map((o) => o.label)).toEqual(["A1"]);
  });
});

describe("POST /questions/:id/options", () => {
  it("creates an option and returns it with 201", async () => {
    const q = await makeQuestion({ question_type: "Dropdown" });
    const res = await call("post", `/questions/${q.id}/options`, {
      label: "  New option  ",
    });
    expect(res.status).toBe(201);
    expect(res.body.label).toBe("New option");
    expect(res.body.question_id).toBe(q.id);

    const rows = await getOptionRows(q.id);
    expect(rows).toHaveLength(1);
    expect(rows[0].id).toBe(res.body.id);
    expect(rows[0].created_by).toBe(user1Id);
  });

  it("appends options with increasing sort order", async () => {
    const q = await makeQuestion({
      question_type: "Dropdown",
      options: ["One", "Two"],
    });
    const res = await call("post", `/questions/${q.id}/options`, {
      label: "Three",
    });
    expect(res.status).toBe(201);
    const listed = await call("get", `/questions/${q.id}/options`);
    expect(listed.body.map((o) => o.label)).toEqual(["One", "Two", "Three"]);
    expect(res.body.sort_order).toBeGreaterThan(listed.body[1].sort_order);
  });

  it("continues after options created directly in the db", async () => {
    const q = await makeQuestion({ question_type: "Checkbox" });
    await createQuestionOption(q.id, "Direct", 5, user1Id);
    const res = await call("post", `/questions/${q.id}/options`, {
      label: "Next",
    });
    expect(res.status).toBe(201);
    expect(res.body.sort_order).toBe(6);
  });

  it.each([
    ["empty body", {}],
    ["missing label", { other: "x" }],
    ["blank label", { label: "   " }],
    ["non-string label", { label: 42 }],
  ])("returns 400 for %s and creates nothing", async (_name, body) => {
    const q = await makeQuestion({ question_type: "Dropdown" });
    const res = await call("post", `/questions/${q.id}/options`, body);
    expect(res.status).toBe(400);
    expect(await getOptionRows(q.id)).toEqual([]);
  });
});
