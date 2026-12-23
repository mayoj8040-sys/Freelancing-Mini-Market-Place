import test from "node:test";
import assert from "node:assert/strict";
import pg from "pg";
import "dotenv/config";
import { readFile } from "node:fs/promises";
import { createApp } from "../server/app.js";

test("project API with a temporary PostgreSQL table", async (t) => {
  if (!process.env.DATABASE_URL)
    throw Error("Set DATABASE_URL before running tests");
  const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await db.connect();
  t.after(() => db.end());
  const schema = await readFile("server/schema.sql", "utf8");
  await db.query(
    schema.replace("CREATE TABLE IF NOT EXISTS", "CREATE TEMP TABLE"),
  );
  const app = createApp(db).listen(0, "127.0.0.1");
  await new Promise((resolve) => app.once("listening", resolve));
  t.after(() => app.close());
  let cookie = "";
  const call = async (method, path, body, status = 200) => {
    const res = await fetch(
      "http://127.0.0.1:" + app.address().port + "/api/projects" + path,
      {
        method,
        headers: { Cookie: cookie, "Content-Type": "application/json" },
        body: JSON.stringify(body),
      },
    );
    if (res.headers.has("set-cookie")) {
      const header = res.headers.get("set-cookie");
      assert.match(header, /HttpOnly/);
      if (process.env.RENDER === "true") assert.match(header, /; Secure/);
      cookie = header.split(";")[0];
    }
    const data = await res.json();
    assert.equal(res.status, status, JSON.stringify(data));
    return data;
  };
  const sample = {
    title: "Olive's storefront",
    description: "Design product pages and checkout.",
    skills: "Figma, UI design, Figma",
    budget: 85000,
    deadline: "2099-03-15",
  };
  await t.test("rejects malformed fields, invalid dates and IDs", async () => {
    for (const patch of [
      { budget: -5 },
      { budget: 1.2 },
      { title: "  " },
      { skills: ", " },
      { deadline: "2099-02-30" },
      { deadline: "2020-01-01" },
      { status: "Hidden" },
      { description: "short" },
    ])
      await call("POST", "", { ...sample, ...patch }, 400);
    await call("GET", "/bad", undefined, 400);
  });
  const row = await call("POST", "", sample, 201),
    path = "/" + row.id;
  await t.test("creates and retrieves normalized fields", async () => {
    assert.equal(row.skills, "Figma, UI design");
    assert.deepEqual(await call("GET", path), row);
    assert.deepEqual(await call("GET", ""), [row]);
  });
  await t.test("changes budget and closes without deleting", async () => {
    await call("PUT", path, { ...sample, budget: 90000, status: "Closed" });
    const updated = await call("GET", path);
    assert.equal(updated.status, "Closed");
    assert.equal(updated.budget, 90000);
  });
  await t.test("isolates another owner", async () => {
    const first = cookie;
    cookie = "";
    for (const m of ["GET", "PUT", "DELETE"])
      await call(m, path, m === "PUT" ? sample : undefined, 404);
    assert.deepEqual(await call("GET", ""), []);
    assert.notEqual(cookie, first);
    cookie = first;
  });
  await t.test("deletes and returns 404 on repeated lookup", async () => {
    await call("DELETE", path);
    await call("GET", path, undefined, 404);
  });
});
