import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  Cloud,
  LayoutDashboard,
  History,
  BookOpen,
  RotateCcw,
  Save,
  ArrowRight,
} from "lucide-react";
import "@fontsource-variable/inter";
import "./style.css";
import {
  analyze,
  rates,
  sizes,
  sample,
  budgetPlan,
} from "../../shared/engine.js";
import { api, usd } from "./common.jsx";
import { Editor, Dialog } from "./Editor.jsx";
import { Inventory } from "./Inventory.jsx";
import { Overview } from "./Overview.jsx";

function App() {
  const [plans, setPlans] = useState([]),
    [draft, set] = useState(null),
    [modal, show] = useState(null),
    [page, go] = useState("Overview"),
    [error, fail] = useState(""),
    [busy, wait] = useState(false);
  useEffect(() => {
    api()
      .then((list) => {
        setPlans(list);
        set(list[0]);
      })
      .catch((e) => fail(e.message));
  }, []);
  if (!draft)
    return (
      <main>
        {error || "Loading CloudLens…"}
        {error && <button onClick={() => location.reload()}>Retry</button>}
      </main>
    );
  const current = plans[0],
    { rows, budget } = draft,
    stats = analyze(rows);
  const dirty =
    budget !== current.budget ||
    JSON.stringify(rows) !== JSON.stringify(current.rows);
  const delta = stats.bill - current.bill;
  const fit = budgetPlan(rows, budget);
  function close() {
    if (!busy) {
      show(null);
      fail("");
    }
  }
  function update(r) {
    set({
      ...draft,
      rows: rows.some((x) => x.id === r.id)
        ? rows.map((x) => (x.id === r.id ? r : x))
        : [...rows, r],
    });
    close();
  }
  async function save(e) {
    e.preventDefault();
    const title = e.target.elements.plan.value.trim();
    if (!title) return fail("Enter a plan name.");
    wait(true);
    try {
      const plan = await api({ base: current._id, title, rows, budget });
      setPlans([plan, ...plans].slice(0, 30));
      set(plan);
      show(null);
      fail("");
    } catch (err) {
      fail(err.message);
    } finally {
      wait(false);
    }
  }
  function load(plan) {
    set(plan);
    go("Overview");
    close();
    window.scrollTo(0, 0);
  }
  const mode = modal?.mode;
  return (
    <>
      <header>
        <div className="wrap">
          <div className="brand">
            <i>
              <Cloud />
            </i>
            CloudLens
          </div>
          <nav>
            {[
              ["Overview", LayoutDashboard],
              ["History", History],
              ["Pricing model", BookOpen],
            ].map(([name, Symbol]) => (
              <button
                key={name}
                aria-pressed={page === name}
                onClick={() => go(name)}
              >
                <Symbol />
                {name}
              </button>
            ))}
          </nav>
          <span className="pill">
            <em />
            Simulation
          </span>
        </div>
      </header>
      <main className="wrap">
        {page === "Overview" ? (
          <>
            <div className="line heading">
              <div>
                <h1>Cost simulator</h1>
                <p>Test infrastructure changes with simulated USD rates.</p>
              </div>
              <div className="flex">
                <button
                  className="outline"
                  disabled={!dirty}
                  onClick={() => set(current)}
                >
                  <RotateCcw />
                  Discard draft
                </button>
                <button
                  className="primary"
                  disabled={!dirty}
                  onClick={() => show({ mode: "save" })}
                >
                  <Save />
                  Save plan
                </button>
              </div>
            </div>
            {dirty && (
              <div className="compare line">
                <b>Unsaved draft · compared with {current.title}</b>
                <div className="flex">
                  {usd(current.bill)} <ArrowRight /> {usd(stats.bill)}{" "}
                  <b>
                    {delta < 0 ? "Save " : delta > 0 ? "Added " : "Change "}
                    {usd(Math.abs(delta))}/mo
                  </b>
                </div>
              </div>
            )}
            {stats.bill > budget * 100 && (
              <div className="line budgetBox">
                <span>
                  {fit.shortfall
                    ? "All current suggestions would still leave you " +
                      usd(fit.shortfall) +
                      " over budget."
                    : "Reach your budget with " +
                      fit.count +
                      " suggested change" +
                      (fit.count === 1 ? "" : "s") +
                      "."}
                </span>
                {!fit.shortfall && (
                  <button
                    className="action"
                    onClick={() => set({ ...draft, rows: fit.proposed })}
                  >
                    Fit to budget <ArrowRight />
                  </button>
                )}
              </div>
            )}
            <Overview {...{ rows, budget, stats, update, show }} />
            <Inventory {...{ rows, show }} />
            <p>
              Baseline · {current.title} (v{current._id}) · Changes stay in this
              tab until saved.
            </p>
          </>
        ) : page === "History" ? (
          <>
            <div className="line heading">
              <h1>Plan history</h1>
              <button
                className="outline"
                onClick={() => show({ mode: "load", item: sample() })}
              >
                Load sample inventory
              </button>
            </div>
            <p>
              Last 30 saved versions. Load a plan to compare it with the latest
              version.
            </p>
            <section className="pad">
              <h2>Monthly estimate by version</h2>
              {plans.map((plan) => (
                <div className="history" key={plan._id}>
                  <div>
                    <b>
                      v{plan._id} · {plan.title}
                    </b>
                    <small>
                      {new Date(plan.createdAt).toLocaleString()} ·{" "}
                      {plan.rows.length} resources
                    </small>
                  </div>
                  <div className="track">
                    <div
                      style={{
                        width:
                          (plan.bill /
                            Math.max(1, ...plans.map((p) => p.bill))) *
                            100 +
                          "%",
                      }}
                    />
                  </div>
                  <b>{usd(plan.bill)}</b>
                  <button
                    className="action"
                    onClick={() => show({ mode: "load", item: plan })}
                  >
                    Load
                  </button>
                </div>
              ))}
            </section>
          </>
        ) : (
          <>
            <h1>Pricing model</h1>
            <p>
              Fictional prices in USD per hour. These estimates never contact a
              cloud provider.
            </p>
            <section className="scroll">
              <table>
                <thead>
                  <tr>
                    <th>Service</th>
                    {sizes.map((s) => (
                      <th key={s}>{s}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(rates).map(([type, values]) => (
                    <tr key={type}>
                      <td>{type}</td>
                      {values.map((v) => (
                        <td key={v}>{usd(v)}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
            <section className="pad">
              <h2>How the estimates work</h2>
              <p>
                Monthly cost = hourly rate × active hours (0–730), summed across
                resources. CPU and memory are manually entered estimates at the
                selected size. Utilization influences recommendations, not the
                rate.
              </p>
              <p>
                <b>Pause</b> if both readings are below 10%. Set hours back
                above zero to resume.
              </p>
              <p>
                <b>Downsize</b> one tier if doubling both readings keeps each at
                or below 75%. Applying this suggestion doubles the readings.
                Manual edits use your own projections.
              </p>
              <p>
                Savings cover one suggestion per resource per pass. Review new
                estimates after each change. Check actual workload requirements
                before any real-world decision.
              </p>
            </section>
          </>
        )}
      </main>
      {mode === "edit" && (
        <Editor {...{ rows, close, update }} item={modal.item} />
      )}
      {mode === "save" && (
        <Dialog title="Save plan" close={close}>
          <form onSubmit={save}>
            <label>
              Plan name
              <input
                required
                name="plan"
                maxLength={48}
                placeholder="e.g. Weekend schedule"
              />
            </label>
            <p>
              {usd(current.bill)} → {usd(stats.bill)} per month. This version
              becomes your new baseline.
            </p>
            <p role="alert">{typeof error === "object" ? error.message + " (" + error.field + ")" : error}</p>
            <button className="primary" disabled={busy}>
              Save version
            </button>
          </form>
        </Dialog>
      )}
      {mode === "budget" && (
        <Dialog title="Monthly budget" close={close}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              set({ ...draft, budget: Number(e.target.elements.amount.value) });
              close();
            }}
          >
            <label>
              Budget in USD
              <input
                name="amount"
                type="number"
                required
                min="1"
                max="1000000"
                defaultValue={budget}
              />
            </label>
            <button className="primary">Apply budget</button>
          </form>
        </Dialog>
      )}
      {mode === "remove" && (
        <Dialog title="Remove resource?" close={close}>
          <p>Remove {modal.item.name} from this draft?</p>
          <button
            className="primary"
            onClick={() => {
              set({
                ...draft,
                rows: rows.filter((r) => r.id !== modal.item.id),
              });
              close();
            }}
          >
            Remove
          </button>
        </Dialog>
      )}
      {mode === "load" && (
        <Dialog title="Load inventory?" close={close}>
          <p>
            This replaces any unsaved changes with{" "}
            {modal.item.title || "the sample inventory"}. Saved versions stay in
            history.
          </p>
          <button className="primary" onClick={() => load(modal.item)}>
            Load draft
          </button>
        </Dialog>
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
