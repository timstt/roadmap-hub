import bcrypt from "bcryptjs";
import { pool } from "./pool.js";

if (process.env.NODE_ENV === "production") {
  console.error("Seed не можна запускати в production.");
  process.exit(1);
}

const BCRYPT_ROUNDS = 12;

async function seed() {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // тут буде вставка даних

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