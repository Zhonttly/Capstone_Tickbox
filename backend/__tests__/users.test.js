import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";

import app from "#app";
import db from "#db/client";
import { verifyToken } from "#utils/jwt";

/**
 * To run them: create backend/.env with DATABASE_URL and JWT_SECRET, 
 * then run npm run db:reset && npm test from backend/. 
 * The reset is needed because the tests log in as the seeded user1@example.com.
 */

// Seeded user (see db/seed.js)
const SEED_EMAIL = "user1@example.com";
const SEED_PASSWORD = "abc123";

// Unique email per call so tests never collide across runs
let counter = 0;
const uniqueEmail = (prefix = "test") =>
  `${prefix}.${Date.now()}.${counter++}@example.com`;

// displayName is required by the API, so default it; tests override it to omit/blank it
const register = (body) =>
  request(app)
    .post("/users/register")
    .send({ displayName: "Test User", ...body });
const login = (body) => request(app).post("/users/login").send(body);

beforeAll(async () => {
  await db.connect();
});

afterAll(async () => {
  await db.end();
});

describe("POST /users/register", () => {
  it("creates a user and returns a token (201)", async () => {
    const res = await register({
      email: uniqueEmail(),
      password: "password1",
    });
    expect(res.status).toBe(201);
    expect(res.text.split(".")).toHaveLength(3);
  });

  it("returns a token that is valid for the new user", async () => {
    const email = uniqueEmail();
    const res = await register({ email, password: "password1" });
    const payload = verifyToken(res.text);
    expect(payload.email).toBe(email);
    expect(payload.id).toEqual(expect.any(Number));
  });

  it("lets the new user log in afterwards", async () => {
    const email = uniqueEmail();
    await register({ email, password: "password1" });
    const res = await login({ email, password: "password1" });
    expect(res.status).toBe(200);
  });

  it.each([
    ["missing email", { password: "password1" }],
    ["missing password", { email: "someone@example.com" }],
    ["empty body", {}],
    ["empty email", { email: "", password: "password1" }],
    ["empty password", { email: "someone@example.com", password: "" }],
    ["whitespace-only email", { email: "   ", password: "password1" }],
    ["whitespace-only password", { email: "someone@example.com", password: "   " }],
    ["missing displayName", { email: "someone@example.com", password: "password1", displayName: undefined }],
    ["empty displayName", { email: "someone@example.com", password: "password1", displayName: "" }],
    ["whitespace-only displayName", { email: "someone@example.com", password: "password1", displayName: "   " }],
  ])("returns 400 for %s", async (_name, body) => {
    const res = await register(body);
    expect(res.status).toBe(400);
  });

  it("stores the trimmed display name", async () => {
    const email = uniqueEmail();
    const res = await register({ email, password: "password1", displayName: "  Jane Doe  " });
    expect(res.status).toBe(201);
    const { rows } = await db.query(
      "SELECT display_name FROM users WHERE email = $1",
      [email],
    );
    expect(rows[0].display_name).toBe("Jane Doe");
  });

  it("returns 400 when there is no request body", async () => {
    const res = await request(app).post("/users/register");
    expect(res.status).toBe(400);
  });

  it("returns 400 for a duplicate email", async () => {
    const email = uniqueEmail();
    expect((await register({ email, password: "password1" })).status).toBe(201);
    expect((await register({ email, password: "password1" })).status).toBe(400);
  });

  it("treats emails as case-insensitive for duplicates", async () => {
    const email = uniqueEmail("case");
    expect((await register({ email, password: "password1" })).status).toBe(201);
    const res = await register({
      email: email.toUpperCase(),
      password: "password1",
    });
    expect(res.status).toBe(400);
  });
});

describe("text with spaces", () => {
  it("accepts a password containing internal spaces", async () => {
    const email = uniqueEmail();
    const password = "my pass word 1";
    expect((await register({ email, password })).status).toBe(201);
    expect((await login({ email, password })).status).toBe(200);
  });

  it("rejects a login where internal spaces were removed", async () => {
    const email = uniqueEmail();
    await register({ email, password: "my pass word 1" });
    const res = await login({ email, password: "mypassword1" });
    expect(res.status).toBe(401);
  });

  it("does not trim passwords", async () => {
    const email = uniqueEmail();
    await register({ email, password: "  padded pass  " });
    expect((await login({ email, password: "padded pass" })).status).toBe(401);
    expect(
      (await login({ email, password: "  padded pass  " })).status,
    ).toBe(200);
  });

  it("trims leading/trailing spaces from emails on register and login", async () => {
    const email = uniqueEmail("trim");
    const res = await register({ email: `  ${email}  `, password: "password1" });
    expect(res.status).toBe(201);
    expect(verifyToken(res.text).email).toBe(email);

    const loginRes = await login({ email: ` ${email} `, password: "password1" });
    expect(loginRes.status).toBe(200);
  });

  it("returns 400 for whitespace-only credentials on login", async () => {
    expect(
      (await login({ email: "   ", password: SEED_PASSWORD })).status,
    ).toBe(400);
    expect((await login({ email: SEED_EMAIL, password: "   " })).status).toBe(
      400,
    );
  });
});

describe("POST /users/login - incorrect credentials", () => {
  it("returns 401 and no token for a wrong password", async () => {
    const res = await login({ email: SEED_EMAIL, password: "wrong-password" });
    expect(res.status).toBe(401);
    expect(res.text.split(".")).not.toHaveLength(3);
  });

  it("returns 401 for an unknown email", async () => {
    const res = await login({
      email: "nobody.here@example.com",
      password: SEED_PASSWORD,
    });
    expect(res.status).toBe(401);
  });

  it("returns 401 for another user's email with this password", async () => {
    const res = await login({
      email: "user2@example.com",
      password: SEED_PASSWORD,
    });
    expect(res.status).toBe(401);
  });

  it("treats passwords as case-sensitive", async () => {
    const res = await login({
      email: SEED_EMAIL,
      password: SEED_PASSWORD.toUpperCase(),
    });
    expect(res.status).toBe(401);
  });

  it("gives the same response for wrong password and unknown email", async () => {
    const wrongPassword = await login({
      email: SEED_EMAIL,
      password: "wrong-password",
    });
    const unknownEmail = await login({
      email: "nobody.here@example.com",
      password: "wrong-password",
    });
    expect(wrongPassword.status).toBe(unknownEmail.status);
    expect(wrongPassword.text).toBe(unknownEmail.text);
  });
});

describe("POST /users/login - missing fields", () => {
  it.each([
    ["missing email", { password: SEED_PASSWORD }],
    ["missing password", { email: SEED_EMAIL }],
    ["empty body", {}],
    ["empty email", { email: "", password: SEED_PASSWORD }],
    ["empty password", { email: SEED_EMAIL, password: "" }],
  ])("returns 400 for %s", async (_name, body) => {
    const res = await login(body);
    expect(res.status).toBe(400);
  });

  it("returns 400 when there is no request body", async () => {
    const res = await request(app).post("/users/login");
    expect(res.status).toBe(400);
  });
});

describe("POST /users/login - success", () => {
  it("returns 200 and a token for the seeded user", async () => {
    const res = await login({ email: SEED_EMAIL, password: SEED_PASSWORD });
    expect(res.status).toBe(200);
    expect(res.text.split(".")).toHaveLength(3);
  });

  it("returns a token containing the user's id and email", async () => {
    const res = await login({ email: SEED_EMAIL, password: SEED_PASSWORD });
    const payload = verifyToken(res.text);
    expect(payload.email).toBe(SEED_EMAIL);
    expect(payload.id).toEqual(expect.any(Number));
  });

  it("accepts email in a different case", async () => {
    const res = await login({
      email: SEED_EMAIL.toUpperCase(),
      password: SEED_PASSWORD,
    });
    expect(res.status).toBe(200);
  });

  it("allows repeated logins", async () => {
    for (let i = 0; i < 2; i++) {
      const res = await login({ email: SEED_EMAIL, password: SEED_PASSWORD });
      expect(res.status).toBe(200);
    }
  });

  it("returns a token accepted as Bearer auth on a protected route", async () => {
    const { text: token } = await login({
      email: SEED_EMAIL,
      password: SEED_PASSWORD,
    });
    // /options/:id requires a token; an unknown id should be 404, not 401
    const authed = await request(app)
      .delete("/options/999999")
      .set("Authorization", `Bearer ${token}`);
    expect(authed.status).toBe(404);

    const anon = await request(app).delete("/options/999999");
    expect(anon.status).toBe(401);
  });
});
