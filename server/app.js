import express from "express";

import { createHash, randomBytes } from "node:crypto";
const clean = (value) => (typeof value === "string" ? value.trim() : "");
export function createApp(db) {
  const app = express();
  app.use(express.json({ limit: "24kb" }));
  app.use(express.static("dist"));
  const path = "/api/projects";
  app.disable("x-powered-by");
  app.get("/healthz", async (req, res) => {
    await db.query("SELECT 1");
    res.json({ ok: true });
  });
  app.use(path, (req, res, next) => {
    res.set("Cache-Control", "private, no-store");
    const secure = process.env.RENDER === "true";
    const name = secure ? "__Host-fmm" : "fmm";
    const cookie = (req.headers.cookie || "")
      .split(";")
      .map((c) => c.trim())
      .find((c) => c.startsWith(name + "="));
    let token = cookie?.slice(name.length + 1);
    if (!token || !/^[a-f0-9]{64}$/.test(token)) {
      token = randomBytes(32).toString("hex");
      res.cookie(name, token, {
        httpOnly: true,
        secure,
        sameSite: "lax",
        path: "/",
        maxAge: 30 * 86400000,
      });
    }
    req.owner = createHash("sha256").update(token).digest("hex");
    next();
  });
  const fields =
    "id,title,description,skills,budget,to_char(deadline,'YYYY-MM-DD') AS deadline,status";
  app.param("id", (req, res, next) => {
    if (
      !/^[1-9]\d{0,9}$/.test(req.params.id) ||
      Number(req.params.id) > 2147483647
    )
      return res.status(400).json({ error: "Invalid project number." });
    next();
  });
  function sendOne(res, result) {
    if (!result.rowCount)
      return res.status(404).json({ error: "Project not found." });
    res.json(result.rows[0]);
  }
  app.get(path, async (req, res) => {
    const result = await db.query(
      `SELECT ${fields} FROM projects WHERE owner_id=$1 ORDER BY id DESC`,
      [req.owner],
    );
    res.json(result.rows);
  });
  app.get(path + "/:id", async (req, res) => {
    sendOne(
      res,
      await db.query(
        `SELECT ${fields} FROM projects WHERE owner_id=$1 AND id=$2`,
        [req.owner, req.params.id],
      ),
    );
  });
  async function save(req, res) {
    const {
      title,
      description,
      skills,
      budget,
      deadline,
      status = "Open",
    } = req.body || {};
    const name = clean(title),
      body = clean(description);
    const tags = [
      ...new Set(clean(skills).split(",").map(clean).filter(Boolean)),
    ].join(", ");
    const date = new Date(clean(deadline) + "T00:00:00Z");
    let error;
    if (name.length < 3 || name.length > 100)
      error = "Use 3–100 characters for the title.";
    else if (body.length < 10 || body.length > 2000)
      error = "Describe the deliverables in 10–2,000 characters.";
    else if (!tags || tags.length > 180)
      error = "Enter skills in up to 180 characters.";
    else if (!Number.isInteger(budget) || budget < 1 || budget > 100000000)
      error = "Use a whole budget of PKR 1–100,000,000.";
    else if (
      !/^\d{4}-\d{2}-\d{2}$/.test(deadline) ||
      !Number.isFinite(+date) ||
      date.toISOString().slice(0, 10) !== deadline ||
      deadline < "0001-01-01"
    )
      error = "Select a valid deadline.";
    else if (!["Open", "Closed"].includes(status)) error = "Invalid status.";
    else if (
      status === "Open" &&
      deadline < new Date(Date.now() + 5 * 3600000).toISOString().slice(0, 10)
    )
      error = "Choose today or later for an open project.";
    if (error) return res.status(400).json({ error });
    const data = [req.owner, name, body, tags, budget, deadline, status];
    if (req.params.id) {
      sendOne(
        res,
        await db.query(
          `UPDATE projects SET title=$2, description=$3,
        skills=$4,budget=$5,deadline=$6,status=$7 WHERE owner_id=$1 AND id=$8 RETURNING ${fields}`,
          [...data, req.params.id],
        ),
      );
    } else {
      const result = await db.query(
        `INSERT INTO projects(owner_id,title,description,skills,budget,deadline,status)
        VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING ${fields}`,
        data,
      );
      res.status(201).json(result.rows[0]);
    }
  }
  app.post(path, save);
  app.put(path + "/:id", save);
  app.delete(path + "/:id", async (req, res) => {
    sendOne(
      res,
      await db.query(
        "DELETE FROM projects WHERE owner_id=$1 AND id=$2 RETURNING id",
        [req.owner, req.params.id],
      ),
    );
  });
  app.use((err, req, res, next) => {
    if (err.status === 400 || err.status === 413)
      return res.status(err.status).json({ error: "Invalid request body." });
    console.error(err.message);
    res
      .status(500)
      .json({ error: "Could not process this request. Please try again." });
  });
  return app;
}
