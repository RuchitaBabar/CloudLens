import test from "node:test";
import assert from "node:assert/strict";
import { MongoClient, ObjectId } from "mongodb";
import {
  sample,
  analyze,
  recommendation,
  total,
  budgetPlan,
} from "../shared/engine.js";
import { createApp } from "../server/app.js";
import { validate } from "../server/validate.js";
const data = { ...sample(), title: "Trial", base: 1 };
const resource = data.rows[0];
test("one recommendation per resource, sorted by savings", () => {
  const { tips, bill, savings, idleCount } = analyze(data.rows);
  assert.equal(tips.length, 4);
  assert.equal(idleCount, 2);
  assert.equal(savings, 27300);
  assert.equal(
    bill - total(data.rows.map((r) => recommendation(r)?.next || r)),
    savings,
  );
  assert.equal(tips[0].next.name, "staging-worker");
});
test("memory prevents downsizing even with low CPU", () => {
  assert.equal(recommendation({ ...resource, cpu: 1, memory: 38 }), null);
  assert.equal(
    recommendation({ ...resource, cpu: 1, memory: 37 }).next.memory,
    74,
  );
});
test("idle threshold and pause", () => {
  assert.equal(
    recommendation({ ...resource, cpu: 9, memory: 9 }).action,
    "Pause",
  );
  assert.equal(
    recommendation({ ...resource, cpu: 10, memory: 9 }).action,
    "Downsize",
  );
  assert.equal(
    recommendation({ ...resource, cpu: 1, memory: 1, hours: 0 }),
    null,
  );
  assert.equal(analyze([]).bill, 0);
});
test("invalid input and duplicate names", () => {
  for (const fields of [
    { hours: 731 },
    { memory: -1 },
    { cpu: 101 },
    { size: 1.2 },
    { type: "toString" },
    { name: " " },
  ])
    assert.ok(validate({ ...data, rows: [{ ...resource, ...fields }] }));
  assert.ok(
    validate({
      ...data,
      rows: [
        resource,
        { ...resource, id: "copy", name: resource.name.toUpperCase() },
      ],
    }),
  );
});
test("MongoDB seed, API validation, recomputed totals, concurrent saves and history", async (t) => {
  const db = new MongoClient(
    process.env.TEST_MONGODB_URI || "mongodb://127.0.0.1:27017/cloudlens_test",
    { serverSelectionTimeoutMS: 5000 },
  );
  await db.connect();
  const plans = db.db().collection("test_" + new ObjectId());
  const app = await createApp(plans);
  const server = app.listen(0, "127.0.0.1");
  t.after(async () => {
    server.close();
    await plans.drop();
    await db.close();
  });
  await new Promise((resolve) => server.once("listening", resolve));
  const url = "http://127.0.0.1:" + server.address().port + "/api/plans";
  const send = (body) =>
    fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  assert.equal((await send({ ...data, budget: 0 })).status, 400);
  const save = () => send({ ...data, bill: 1, rows: [resource] });
  const results = await Promise.all([save(), save()]);
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 409]);
  assert.equal((await save()).status, 409);
  const list = await (await fetch(url)).json();
  assert.deepEqual(
    list.map((p) => p._id),
    [2, 1],
  );
  assert.equal(list[0].bill, 23360);
  assert.equal((await plans.findOne({ _id: 2 })).bill, 23360);
});
test("budget planner uses fewest suggestions and reports infeasible budgets", () => {
  const plan = budgetPlan(data.rows, 1100);
  assert.equal(plan.count, 1);
  assert.equal(total(plan.proposed), 108980);
  assert.equal(budgetPlan(data.rows, 1000).count, 3);
  assert.equal(budgetPlan(data.rows, 900).shortfall, 3360);
  assert.equal(budgetPlan(data.rows, 1300).count, 0);
  assert.equal(total(data.rows), 120660);
});
