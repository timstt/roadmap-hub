import bcrypt from "bcryptjs";
import { pool } from "./pool.js";


    const DEMO_PASSWORD = "demo1234"; // тільки для локальної розробки

 const DEMO_USERS = [
  { email: "admin@demo.test", role: "admin" },
  { email: "alice@demo.test", role: "user" },
  { email: "bob@demo.test", role: "user" },
];

if (process.env.NODE_ENV === "production") {
  console.error("Seed не можна запускати в production.");
  process.exit(1);
}

const BCRYPT_ROUNDS = 12;

async function seed() {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // 1. Користувачі
    const passwordHash = await bcrypt.hash(DEMO_PASSWORD, BCRYPT_ROUNDS);
    const userIds = new Map<string, number>();

    for (const user of DEMO_USERS) {
      await client.query(
        `INSERT INTO users (email, password_hash, role)
         VALUES ($1, $2, $3)
         ON CONFLICT (email) DO NOTHING`,
        [user.email, passwordHash, user.role]
      );
      const result = await client.query<{ id: number }>(
        "SELECT id FROM users WHERE email = $1",
        [user.email]
      );
      const row = result.rows[0];
      if (!row) throw new Error(`User not found after insert: ${user.email}`);
      userIds.set(user.email, row.id);
    }

    const adminId = userIds.get("admin@demo.test")!;
    const aliceId = userIds.get("alice@demo.test")!;
    const bobId = userIds.get("bob@demo.test")!;

    // 2. Продукт
    await client.query(
      `INSERT INTO products (name, slug, owner_id)
       VALUES ($1, $2, $3)
       ON CONFLICT (slug) DO NOTHING`,
      ["Roadmap Hub Demo", "demo", adminId]
    );
    const productResult = await client.query<{ id: number }>(
      "SELECT id FROM products WHERE slug = $1",
      ["demo"]
    );
    const productRow = productResult.rows[0];
    if (!productRow) throw new Error("Product not found after insert");
    const productId = productRow.id;

        // 3. Ідеї, голоси, коментарі (пропускаємо, якщо вже є ідеї)
    const countResult = await client.query<{ n: number }>(
      "SELECT count(*)::int AS n FROM ideas WHERE product_id = $1",
      [productId]
    );

    if ((countResult.rows[0]?.n ?? 0) > 0) {
      console.log("ideas: skip (already seeded)");
    } else {
      const demoIdeas = [
        { title: "Голосування за ідеї", description: "Користувачі голосують за ідеї, які хочуть побачити в продукті.", status: "shipped", authorId: aliceId, reach: 800, impact: 3, confidence: 90, effort: 2 },
        { title: "Коментарі до ідей", description: "Обговорення під кожною ідеєю.", status: "shipped", authorId: bobId, reach: 600, impact: 2, confidence: 80, effort: 3 },
        { title: "RICE-скоринг", description: "Автоматичний розрахунок пріоритету за Reach, Impact, Confidence, Effort.", status: "in_progress", authorId: adminId, reach: 500, impact: 3, confidence: 70, effort: 4 },
        { title: "Публічна сторінка роадмапу", description: "Сторінка, яку можна показати клієнтам без входу.", status: "in_progress", authorId: adminId, reach: 1000, impact: 2, confidence: 60, effort: 5 },
        { title: "Сповіщення про зміну статусу", description: "Лист або push, коли статус ідеї змінився.", status: "planned", authorId: aliceId, reach: 700, impact: 2, confidence: 70, effort: 3 },
        { title: "Фільтри за статусом", description: "Швидко показати лише ідеї в потрібному статусі.", status: "planned", authorId: bobId, reach: 400, impact: 1, confidence: 90, effort: 1 },
        { title: "Експорт у CSV", description: "Вивантаження списку ідей для звітів.", status: "new", authorId: bobId, reach: null, impact: null, confidence: null, effort: null },
        { title: "Інтеграція з Jira", description: "Створювати задачі в Jira з ідей.", status: "new", authorId: aliceId, reach: 300, impact: 3, confidence: 40, effort: 8 },
        { title: "Темна тема", description: null, status: "new", authorId: aliceId, reach: null, impact: null, confidence: null, effort: null },
      ];

      const ideaIds: number[] = [];

      for (const idea of demoIdeas) {
        const result = await client.query<{ id: number }>(
          `INSERT INTO ideas
             (product_id, author_id, title, description, status, reach, impact, confidence, effort)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
           RETURNING id`,
          [
            productId, idea.authorId, idea.title, idea.description, idea.status,
            idea.reach, idea.impact, idea.confidence, idea.effort,
          ]
        );
        const row = result.rows[0];
        if (!row) throw new Error(`Idea not inserted: ${idea.title}`);
        ideaIds.push(row.id);
      }

      // Голоси: [користувач, індекс ідеї у demoIdeas]
      const demoVotes: [number, number][] = [
        [aliceId, 1], [aliceId, 2], [aliceId, 3], [aliceId, 5],
        [bobId, 0], [bobId, 2], [bobId, 4], [bobId, 7],
      ];

      for (const [userId, ideaIndex] of demoVotes) {
        await client.query(
          `INSERT INTO votes (user_id, idea_id)
           VALUES ($1, $2)
           ON CONFLICT DO NOTHING`,
          [userId, ideaIds[ideaIndex]]
        );
      }

      // Коментарі
      const demoComments = [
        { ideaIndex: 2, authorId: adminId, body: "Починаємо з простої формули, складніші моделі додамо потім." },
        { ideaIndex: 2, authorId: aliceId, body: "Було б добре бачити, з чого складається оцінка." },
        { ideaIndex: 3, authorId: bobId, body: "Це нам знадобиться вже на демо для клієнтів." },
        { ideaIndex: 7, authorId: adminId, body: "Спершу дослідимо API, потім оцінимо трудомісткість." },
        { ideaIndex: 4, authorId: bobId, body: "Достатньо листів, push можна пізніше." },
      ];

      for (const comment of demoComments) {
        await client.query(
          "INSERT INTO comments (idea_id, author_id, body) VALUES ($1, $2, $3)",
          [ideaIds[comment.ideaIndex], comment.authorId, comment.body]
        );
      }

      console.log(
        `ideas: ${ideaIds.length}, votes: ${demoVotes.length}, comments: ${demoComments.length}`
      );
    }

    await client.query("COMMIT");
    console.log("seed: ok");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

seed().catch((error) => {
  console.error("Seed failed:", error);
  process.exitCode = 1;
});