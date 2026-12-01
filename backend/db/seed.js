import db from "#db/client";
import { faker } from "@faker-js/faker";

import { createUser } from "./queries/users.js";
import { createLookup } from "./queries/lookup.js";
import { createForm } from "./queries/form.js";
import { createQuestion } from "./queries/question.js";
import { createQuestionOption } from "./queries/question_option.js";
import { createResponse } from "./queries/response.js";
import { createAnswer } from "./queries/answer.js";
import { createAnswerOption } from "./queries/answer_option.js";

await db.connect();
await seed();
await db.end();
console.log("🌱 Database seeded.");

async function seed() {
  // ---- Users ----
  const user1 = await createUser("user1@example.com", "abc123", "User One");
  const user2 = await createUser("user2@example.com", "xyz321", "User Two");

  // ---- Lookups ----
  const typeTitles = [
    "Multiple Choice",
    "Dropdown",
    "Checkbox",
    "Text Input",
    "Calendar",
    "Scale",
  ];
  const types = {};
  for (const [i, title] of typeTitles.entries()) {
    types[title] = await createLookup("question_type", title, i + 1, user1.id);
  }

  // 5 distinct random colors
  const colorTitles = new Set();
  while (colorTitles.size < 5) colorTitles.add(faker.color.human());
  const colors = [];
  for (const [i, title] of [...colorTitles].entries()) {
    colors.push(await createLookup("color", title, i + 1, user1.id));
  }

  // Forms require a status, so seed a couple of statuses too
  await createLookup("form_status", "Draft", 1, user1.id);
  const published = await createLookup("form_status", "Published", 2, user1.id);

  // ---- Forms & questions ----
  const forms = {}; // forms[userId] = [{ form, questions }, { form, questions }]
  for (const user of [user1, user2]) {
    forms[user.id] = [];
    for (let i = 1; i <= 2; i++) {
      const form = await createForm(
        user.id,
        `${user.display_name} Form ${i}`,
        faker.lorem.sentence(),
        published.id,
        faker.helpers.arrayElement(colors).title,
        faker.helpers.arrayElement(colors).title,
        user.id,
      );
      const questions = await seedQuestions(form, user.id, types);
      forms[user.id].push({ form, questions });
    }
  }

  // ---- Responses (first form of each user has none) ----
  // User 1, form 2: response A answers everything, response B only the calendar
  const u1 = forms[user1.id][1];
  const u1a = await createResponse(u1.form.id);
  await answerAll(u1a, u1.questions);
  const u1b = await createResponse(u1.form.id);
  await createAnswer(u1b.id, u1.questions.calendar.id, {
    date: faker.date.recent({ days: 30 }),
  });

  // User 2, form 2: response A answers everything, response B only required
  const u2 = forms[user2.id][1];
  const u2a = await createResponse(u2.form.id);
  await answerAll(u2a, u2.questions);
  const u2b = await createResponse(u2.form.id);
  await answerChoice(u2b.id, u2.questions.yesNo);
  await answerChoice(u2b.id, u2.questions.nouns);
}

// Creates the 5 questions (and options) for a form
async function seedQuestions(form, userId, types) {
  // 1. Yes/No - required
  const yesNo = await createQuestion(
    form.id,
    types["Multiple Choice"].id,
    "Do you agree?",
    true,
    1,
    null,
    null,
    null,
    null,
    userId,
  );
  yesNo.options = [
    await createQuestionOption(yesNo.id, "Yes", 1, userId),
    await createQuestionOption(yesNo.id, "No", 2, userId),
  ];

  // 2. Dropdown of 5 random nouns - required
  const nouns = await createQuestion(
    form.id,
    types["Dropdown"].id,
    "Pick your favorite:",
    true,
    2,
    null,
    null,
    null,
    null,
    userId,
  );
  nouns.options = [];
  for (let i = 1; i <= 5; i++) {
    nouns.options.push(
      await createQuestionOption(nouns.id, faker.word.noun(), i, userId),
    );
  }

  // 3. Scale - optional
  const scale = await createQuestion(
    form.id,
    types["Scale"].id,
    "How satisfied are you?",
    false,
    3,
    1,
    5,
    "Not satisfied",
    "Very satisfied",
    userId,
  );

  // 4. Calendar - optional
  const calendar = await createQuestion(
    form.id,
    types["Calendar"].id,
    "When would you like to start?",
    false,
    4,
    null,
    null,
    null,
    null,
    userId,
  );

  // 5. Text input - optional
  const text = await createQuestion(
    form.id,
    types["Text Input"].id,
    "Any other comments?",
    false,
    5,
    null,
    null,
    null,
    null,
    userId,
  );

  return { yesNo, nouns, scale, calendar, text };
}

// Answer a choice question by picking one of its options at random
async function answerChoice(responseId, question) {
  const answer = await createAnswer(responseId, question.id);
  const option = faker.helpers.arrayElement(question.options);
  await createAnswerOption(answer.id, option.id);
}

// Answer every question on a form
async function answerAll(response, q) {
  await answerChoice(response.id, q.yesNo);
  await answerChoice(response.id, q.nouns);
  await createAnswer(response.id, q.scale.id, {
    number: faker.number.int({ min: 1, max: 5 }),
  });
  await createAnswer(response.id, q.calendar.id, {
    date: faker.date.recent({ days: 30 }),
  });
  await createAnswer(response.id, q.text.id, { text: faker.lorem.sentence() });
}
