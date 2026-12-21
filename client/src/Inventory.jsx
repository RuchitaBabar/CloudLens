import React, { useState } from "react";
import { Pencil, Trash2, Plus, Search } from "lucide-react";
import { cost, idle, sizes } from "../../shared/engine.js";
import { usd, Icon, kinds } from "./common.jsx";
function Meter({ n }) {
  return (
    <div className="meter">
      <div className="track">
        <div
          style={{ width: n + "%", background: n > 75 ? "#e78737" : undefined }}
        />
      </div>
      {n}%
    </div>
  );
}
export function Inventory({ rows, show }) {
  const [q, search] = useState(""),
    [type, filter] = useState("All services");
  const visible = rows.filter(
    (r) =>
      r.name.toLowerCase().includes(q.trim().toLowerCase()) &&
      (type === "All services" || r.type === type),
  );
  return (
    <section>
      <div className="line pad">
        <h2>
          Resources <small>{rows.length}</small>
        </h2>
        <div className="flex">
          <span className="pill">
            <small>
              {rows.length} / 100 resources
            </small>
          </span>
          <label className="search">
            <Search />
            <input
              aria-label="Search resources"
              type="search"
              placeholder="Search resources"
              value={q}
              onChange={(e) => search(e.target.value)}
            />
          </label>
          <select
            aria-label="Filter service"
            value={type}
            onChange={(e) => filter(e.target.value)}
          >
            {["All services", ...Object.keys(kinds)].map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
          <button
            className="outline"
            disabled={rows.length >= 100}
            onClick={() => show({ mode: "edit" })}
          >
            <Plus />
            Add resource
          </button>
        </div>
      </div>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {[
                "Resource",
                "Size",
                "Hours",
                "CPU",
                "Memory",
                "State",
                "Cost / mo",
                "Actions",
              ].map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map((r) => (
              <tr key={r.id}>
                <td>
                  <div className="flex">
                    <Icon type={r.type} />
                    <div>
                      <b>{r.name}</b>
                      <small>{r.type}</small>
                    </div>
                  </div>
                </td>
                <td>{sizes[r.size]}</td>
                <td>{r.hours}h</td>
                <td>
                  <Meter n={r.cpu} />
                </td>
                <td>
                  <Meter n={r.memory} />
                </td>
                <td>
                  <span
                    className={
                      !r.hours ? "pill" : idle(r) ? "pill amber" : "pill green"
                    }
                  >
                    {!r.hours ? "Paused" : idle(r) ? "Idle" : "Active"}
                  </span>
                </td>
                <td>
                  <b>{usd(cost(r))}</b>
                </td>
                <td>
                  <div className="flex">
                    <button
                      aria-label={"Edit " + r.name}
                      onClick={() => show({ mode: "edit", item: r })}
                    >
                      <Pencil />
                    </button>
                    <button
                      aria-label={"Remove " + r.name}
                      onClick={() => show({ mode: "remove", item: r })}
                    >
                      <Trash2 />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!visible.length && (
        <p className="pad">
          No resources match. Clear filters or add a resource.
        </p>
      )}
    </section>
  );
}
