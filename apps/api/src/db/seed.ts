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

    // тимчасовий лог
    console.log({ adminId, aliceId, bobId, productId });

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