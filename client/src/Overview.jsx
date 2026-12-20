import React from "react";
import {
  Coins,
  Sparkles,
  Target,
  PauseCircle,
  ArrowRight,
  Pencil,
} from "lucide-react";
import { usd, Icon, kinds } from "./common.jsx";
import { total } from "../../shared/engine.js";
export function Overview({ rows, budget, stats, update, show }) {
  const { bill, tips, savings, idleCount } = stats;
  const ratio = bill / budget;
  const groups = Object.keys(kinds).map((type) => ({
    type,
    value: total(rows.filter((r) => r.type === type)),
  }));
  let angle = 0;
  const stops = groups
    .map(({ type, value }) => {
      const start = angle;
      angle += (value / bill) * 100;
      return "var(--" + type + ") " + start + "% " + angle + "%";
    })
    .join(",");
  return (
    <>
      <div className="stats">
        <section className="featured">
          <div>
            <Coins />
            Monthly cost
          </div>
          <strong>{usd(bill)}</strong>
          <small>{rows.filter((r) => r.hours).length} running resources</small>
        </section>
        <section>
          <div>
            <Sparkles />
            Potential savings
          </div>
          <strong className="mint">{usd(savings)}</strong>
          <small>
            {bill ? ((savings / bill) * 100).toFixed(1) : 0}% of monthly cost
          </small>
        </section>
        <section>
          <div>
            <Target />
            Budget used{" "}
            <button
              aria-label="Edit budget"
              onClick={() => show({ mode: "budget" })}
            >
              <Pencil />
            </button>
          </div>
          <strong className={ratio > 100 ? "warn" : ""}>
            {ratio.toFixed(1)}%
          </strong>
          <small>
            {ratio > 100
              ? usd(bill - budget * 100) + " over"
              : ratio >= 90
                ? "Near limit ·"
                : "Of"}{" "}
            {usd(budget * 100)}
          </small>
        </section>
        <section>
          <div>
            <PauseCircle />
            Idle resources
          </div>
          <strong>
            {idleCount} <small>/ {rows.length}</small>
          </strong>
          <small>CPU &amp; memory below 10%</small>
        </section>
      </div>
      <div className="panels">
        <section className="pad">
          <div className="line">
            <h2>Cost by service</h2>
            <small>Monthly · USD</small>
          </div>
          <div className="chart">
            <div
              className="ring"
              style={{
                background: bill ? "conic-gradient(" + stops + ")" : "#edf0f6",
              }}
            >
              <div>
                <strong>{rows.length}</strong>
                <small>Resources</small>
              </div>
            </div>
            <div>
              {groups.map((g) => (
                <div className="legend" key={g.type}>
                  <em style={{ background: "var(--" + g.type + ")" }} />
                  {g.type}
                  <b>{usd(g.value)}</b>
                </div>
              ))}
            </div>
          </div>
        </section>
        <section className="pad">
          <div className="line">
            <h2>
              Recommendations <small>{tips.length}</small>
            </h2>
            <small>Highest savings first</small>
          </div>
          <div className="tips">
            {tips.map(({ next, reason, action, saving }) => (
              <div className="tip" key={next.id}>
                <Icon type={next.type} />
                <div>
                  <b>{next.name}</b>
                  <small>{reason}</small>
                </div>
                <b className="mint">−{usd(saving)}</b>
                <button className="action" onClick={() => update(next)}>
                  {action}
                  <ArrowRight />
                </button>
              </div>
            ))}
            {!tips.length && (
              <p>No idle or safely downsizable resources under this model.</p>
            )}
          </div>
        </section>
      </div>
    </>
  );
}
