import express from "express";
import { fileURLToPath } from "node:url";
import { sample, total } from "../shared/engine.js";
import { validate } from "./validate.js";

export async function createApp(plans) {
  const app = express();
  const demo = sample();
  await plans.updateOne(
    { _id: 1 },
    {
      $setOnInsert: {
        ...demo,
        title: "Initial inventory",
        bill: total(demo.rows),
        createdAt: new Date(),
      },
    },
    { upsert: true },
  );
  app.use(express.json({ limit: "128kb" }));
  app.use(
    express.static(fileURLToPath(new URL("../client/dist", import.meta.url))),
  );
  app.use("/api", (req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });
  app.get("/api/plans", async (req, res) => {
    res.json(await plans.find().sort({ _id: -1 }).limit(30).toArray());
  });
  app.post("/api/plans", async (req, res) => {
    const error = validate(req.body);
    if (error)
      return res
        .status(400)
        .json({ error: error.message, field: error.field });
    const { base, title, budget } = req.body;
    const rows = req.body.rows.map(
      ({ id, name, type, size, hours, cpu, memory }) => ({
        id,
        name: name.trim(),
        type,
        size,
        hours,
        cpu,
        memory,
      }),
    );
    const latest = await plans.find().sort({ _id: -1 }).limit(1).next();
    if (latest._id !== base)
      return res
        .status(409)
        .json({
          error:
            "Another plan was saved. Reload before editing the latest version.",
        });
    // Two simultaneous writes for the same base contend for one unique MongoDB key.
    const plan = {
      _id: base + 1,
      title: title.trim(),
      budget,
      rows,
      bill: total(rows),
      createdAt: new Date(),
    };
    await plans.insertOne(plan);
    res.status(201).json(plan);
  });
  app.use((req, res) => res.status(404).json({ error: "Unknown route." }));
  app.use((err, req, res, next) => {
    if (err.code === 11000)
      return res
        .status(409)
        .json({ error: "Plan changed. Reload to see the latest version." });
    if (err.status === 413)
      return res.status(413).json({ error: "Plan too large." });
    if (err.status === 400)
      return res.status(400).json({ error: "Invalid JSON." });
    console.error(err.name);
    res.status(500).json({ error: "Database unavailable. Please retry." });
  });
  return app;
}
