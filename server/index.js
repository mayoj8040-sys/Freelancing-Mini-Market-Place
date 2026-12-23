import "dotenv/config";
import pg from "pg";
import { readFile } from "node:fs/promises";
import { createApp } from "./app.js";

if (!process.env.DATABASE_URL) throw Error("Set DATABASE_URL in .env first.");
const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });
db.on("error", (error) => console.error("Database pool error", error.code));
await db.query(
  await readFile(new URL("./schema.sql", import.meta.url), "utf8"),
);
const port = Number(process.env.PORT || 3000);
const host = process.env.RENDER === "true" ? "0.0.0.0" : "127.0.0.1";
createApp(db).listen(port, host, () =>
  console.log("Listening on " + host + ":" + port),
);
