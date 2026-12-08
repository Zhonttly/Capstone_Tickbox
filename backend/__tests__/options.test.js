import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";

import app from "#app";
import db from "#db/client";
import {
  createQuestionOption,
} from "#db/queries/question_option";
import { createResponse } from "#db/queries/response";
import { createAnswer } from "#db/queries/answer";
import { createAnswerOption } from "#db/queries/answer_option";

const USER1 = { email: "user1@example.com", password: "abc123" };
const USER2 = { email: "user2@example.com", password: "xyz321" };

let token1, token2; // bearer tokens
let user1Id, user2Id;
let question1; // a question on a form owned by user1
let formId1;
const created = []; // option ids to clean up

async function getToken(creds) {
  const res = await request(app).post("/users/login").send(creds);
  return res.text;
}

// Creates a throwaway option on user1's question
async function makeOption(label = "Fixture option", sortOrder = 99) {
  const option = await createQuestionOption(
    question1,
    label,
    sortOrder,
    user1Id,
  );
  created.push(option.id);
  return option;
}

async function getRow(id) {
  const { rows } = await db.query(
    "SELECT * FROM question_option WHERE id = $1",
    [id],
  );
  return rows[0];
}

const patch = (id, body, token = token1) => {
  const req = request(app).patch(`/options/${id}`);
  if (token) req.set("Authorization", `Bearer ${token}`);
  return body === undefined ? req : req.send(body);
};
const del = (id, token = token1) => {
  const req = request(app).delete(`/options/${id}`);
  if (token) req.set("Authorization", `Bearer ${token}`);
  return req;
};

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

  const {
    rows: [q],
  } = await db.query(
    `SELECT q.id, q.form_id FROM question q
     JOIN form f ON f.id = q.form_id
     WHERE f.owner_user_id = $1
     ORDER BY q.id LIMIT 1`,
    [user1Id],
  );
  question1 = q.id;
  formId1 = q.form_id;
});

afterAll(async () => {
  // Remove fixtures (answers first because of foreign keys)
  if (created.length) {
    await db.query("DELETE FROM answer_option WHERE option_id = ANY($1)", [
      created,
    ]);
    await db.query("DELETE FROM question_option WHERE id = ANY($1)", [created]);
  }
  await db.end();
});

describe("authentication", () => {
  it("PATCH without a token returns 401 and changes nothing", async () => {
    const opt = await makeOption("Original");
    const res = await patch(opt.id, { label: "Hacked" }, null);
    expect(res.status).toBe(401);
    expect((await getRow(opt.id)).label).toBe("Original");
  });

  it("DELETE without a token returns 401 and deletes nothing", async () => {
    const opt = await makeOption();
    const res = await del(opt.id, null);
    expect(res.status).toBe(401);
    expect(await getRow(opt.id)).toBeDefined();
  });

  it("returns 401 for a malformed token", async () => {
    const opt = await makeOption();
    expect((await patch(opt.id, { label: "x" }, "garbage")).status).toBe(401);
    expect((await del(opt.id, "garbage")).status).toBe(401);
  });

  it("returns 401 when the header has no Bearer prefix", async () => {
    const opt = await makeOption();
    const res = await request(app)
      .delete(`/options/${opt.id}`)
      .set("Authorization", token1);
    expect(res.status).toBe(401);
  });
});

describe("PATCH /options/:id - success", () => {
  it("updates the label and returns the option", async () => {
    const opt = await makeOption("Before");
    const res = await patch(opt.id, { label: "New label" });
    expect(res.status).toBe(200);
    expect(res.body.id).toBe(opt.id);
    expect(res.body.label).toBe("New label");
    expect((await getRow(opt.id)).label).toBe("New label");
  });

  it("leaves other options and other fields unchanged", async () => {
    const a = await makeOption("A", 50);
    const b = await makeOption("B", 51);
    await patch(a.id, { label: "A2" });

    const rowA = await getRow(a.id);
    expect(rowA.question_id).toBe(a.question_id);
    expect(rowA.sort_order).toBe(50);
    expect((await getRow(b.id)).label).toBe("B");
  });

  it("records who made the change", async () => {
    const opt = await makeOption();
    await patch(opt.id, { label: "Changed" });
    const row = await getRow(opt.id);
    expect(row.updated_by).toBe(user1Id);
    expect(new Date(row.updated_at).getTime()).toBeGreaterThanOrEqual(
      new Date(opt.updated_at).getTime(),
    );
  });

  it("allows patching to the same label", async () => {
    const opt = await makeOption("Same");
    expect((await patch(opt.id, { label: "Same" })).status).toBe(200);
  });
});

describe("PATCH /options/:id - text with spaces", () => {
  it("keeps internal spaces", async () => {
    const opt = await makeOption();
    const res = await patch(opt.id, { label: "Strongly   agree" });
    expect(res.status).toBe(200);
    expect((await getRow(opt.id)).label).toBe("Strongly   agree");
  });

  it("trims leading and trailing spaces", async () => {
    const opt = await makeOption();
    const res = await patch(opt.id, { label: "  Maybe  " });
    expect(res.status).toBe(200);
    expect(res.body.label).toBe("Maybe");
    expect((await getRow(opt.id)).label).toBe("Maybe");
  });

  it("rejects a whitespace-only label with 400", async () => {
    const opt = await makeOption("Keep me");
    const res = await patch(opt.id, { label: "   " });
    expect(res.status).toBe(400);
    expect((await getRow(opt.id)).label).toBe("Keep me");
  });

  it.each([
    ["quotes", `O'Brien "quoted"`],
    ["unicode", "Café ☕ 日本語"],
    ["sql-like text", "'; DROP TABLE question_option; --"],
    ["long text", "x".repeat(1000)],
  ])("round-trips %s exactly", async (_name, label) => {
    const opt = await makeOption();
    const res = await patch(opt.id, { label });
    expect(res.status).toBe(200);
    expect((await getRow(opt.id)).label).toBe(label);
  });
});

describe("PATCH /options/:id - invalid input", () => {
  it.each([
    ["empty body", {}],
    ["empty label", { label: "" }],
    ["null label", { label: null }],
    ["number label", { label: 123 }],
    ["array label", { label: ["a"] }],
    ["object label", { label: { a: 1 } }],
  ])("returns 400 for %s and leaves the row unchanged", async (_n, body) => {
    const opt = await makeOption("Untouched");
    const res = await patch(opt.id, body);
    expect(res.status).toBe(400);
    expect((await getRow(opt.id)).label).toBe("Untouched");
  });

  it("returns 400 when there is no body", async () => {
    const opt = await makeOption("Untouched");
    const res = await patch(opt.id, undefined);
    expect(res.status).toBe(400);
    expect((await getRow(opt.id)).label).toBe("Untouched");
  });

  it("returns 400 for a non-numeric id", async () => {
    const res = await patch("abc", { label: "x" });
    expect(res.status).toBe(400);
  });
});

describe("not found", () => {
  it("PATCH nonexistent id returns 404", async () => {
    expect((await patch(999999, { label: "x" })).status).toBe(404);
  });

  it("DELETE nonexistent id returns 404", async () => {
    expect((await del(999999)).status).toBe(404);
  });

  it.each([0, -1])("returns 404 for id %i", async (id) => {
    expect((await patch(id, { label: "x" })).status).toBe(404);
    expect((await del(id)).status).toBe(404);
  });

  it("DELETE twice returns 204 then 404", async () => {
    const opt = await makeOption();
    expect((await del(opt.id)).status).toBe(204);
    expect((await del(opt.id)).status).toBe(404);
  });

  it("PATCH after delete returns 404", async () => {
    const opt = await makeOption();
    await del(opt.id);
    expect((await patch(opt.id, { label: "x" })).status).toBe(404);
  });

  it("validates the body before checking existence (400, not 404)", async () => {
    expect((await patch(999999, {})).status).toBe(400);
  });
});

describe("DELETE /options/:id - success", () => {
  it("returns 204 with an empty body and removes the row", async () => {
    const opt = await makeOption();
    const res = await del(opt.id);
    expect(res.status).toBe(204);
    expect(res.text).toBe("");
    expect(await getRow(opt.id)).toBeUndefined();
  });

  it("leaves sibling options in place", async () => {
    const a = await makeOption("A");
    const b = await makeOption("B");
    await del(a.id);
    expect(await getRow(b.id)).toBeDefined();
  });
});

describe("DELETE /options/:id - options with answers", () => {
  it("returns 409 and keeps an option that has answers", async () => {
    const answered = await makeOption("Answered");
    const unanswered = await makeOption("Unanswered");

    const response = await createResponse(formId1);
    const answer = await createAnswer(response.id, question1);
    await createAnswerOption(answer.id, answered.id);

    const res = await del(answered.id);
    expect(res.status).toBe(409);
    expect(await getRow(answered.id)).toBeDefined();

    // Unanswered sibling can still be deleted
    expect((await del(unanswered.id)).status).toBe(204);

    // cleanup of the answer chain
    await db.query("DELETE FROM answer_option WHERE answer_id = $1", [
      answer.id,
    ]);
    await db.query("DELETE FROM answer WHERE id = $1", [answer.id]);
    await db.query("DELETE FROM response WHERE id = $1", [response.id]);
  });
});

describe("ownership", () => {
  it("non-owner PATCH returns 403 and changes nothing", async () => {
    const opt = await makeOption("Mine");
    const res = await patch(opt.id, { label: "Stolen" }, token2);
    expect(res.status).toBe(403);
    expect((await getRow(opt.id)).label).toBe("Mine");
  });

  it("non-owner DELETE returns 403 and deletes nothing", async () => {
    const opt = await makeOption();
    const res = await del(opt.id, token2);
    expect(res.status).toBe(403);
    expect(await getRow(opt.id)).toBeDefined();
  });

  it("owner can patch and delete their own option", async () => {
    const opt = await makeOption();
    expect((await patch(opt.id, { label: "Owned" })).status).toBe(200);
    expect((await del(opt.id)).status).toBe(204);
  });

  it("non-owner on a nonexistent id gets 404", async () => {
    expect((await patch(999999, { label: "x" }, token2)).status).toBe(404);
    expect((await del(999999, token2)).status).toBe(404);
  });

  it("non-owner with a missing label gets 400", async () => {
    const opt = await makeOption();
    expect((await patch(opt.id, {}, token2)).status).toBe(400);
  });

  it("a user can edit options on their own form (user2)", async () => {
    const {
      rows: [q],
    } = await db.query(
      `SELECT q.id FROM question q JOIN form f ON f.id = q.form_id
       WHERE f.owner_user_id = $1 ORDER BY q.id LIMIT 1`,
      [user2Id],
    );
    const opt = await createQuestionOption(q.id, "U2", 99, user2Id);
    created.push(opt.id);
    expect((await patch(opt.id, { label: "U2 edited" }, token2)).status).toBe(
      200,
    );
    expect((await patch(opt.id, { label: "nope" }, token1)).status).toBe(403);
  });
});

describe("other methods", () => {
  it.each(["get", "post", "put"])("%s is not a server error", async (method) => {
    const opt = await makeOption();
    const res = await request(app)
      [method](`/options/${opt.id}`)
      .set("Authorization", `Bearer ${token1}`);
    expect(res.status).toBeLessThan(500);
  });
});
