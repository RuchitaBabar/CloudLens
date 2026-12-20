import React, { useState, useRef, useEffect } from "react";
import { X } from "lucide-react";
import { cost, rates, sizes } from "../../shared/engine.js";
import { usd } from "./common.jsx";
export function Dialog({ title, close, children }) {
  const ref = useRef();
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      aria-label={title}
    >
      <div className="line">
        <h2>{title}</h2>
        <button aria-label="Close" onClick={close}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function Editor({ item, rows, close, update }) {
  const [r, set] = useState(
    item || {
      name: "",
      type: "Compute",
      size: 1,
      hours: 730,
      cpu: 25,
      memory: 40,
    },
  );
  const duplicate = rows.some(
    (x) =>
      x.id !== r.id && x.name.toLowerCase() === r.name.trim().toLowerCase(),
  );
  const field = (key, numeric = false) => ({
    value: r[key],
    onChange: (e) =>
      set({
        ...r,
        [key]:
          numeric && e.target.value !== ""
            ? Number(e.target.value)
            : e.target.value,
      }),
  });
  function submit(e) {
    e.preventDefault();
    if (duplicate || !r.name.trim()) return;
    update({ ...r, name: r.name.trim(), id: r.id || crypto.randomUUID() });
  }
  return (
    <Dialog title={item ? "Edit resource" : "Add resource"} close={close}>
      <form onSubmit={submit}>
        <label>
          Resource name
          <input
            required
            maxLength={40}
            placeholder="e.g. billing-api"
            {...field("name")}
          />
        </label>
        {duplicate && <p role="alert">Name already in use.</p>}
        <div className="pair">
          <label>
            Service
            <select {...field("type")}>
              {Object.keys(rates).map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <label>
            Size
            <select {...field("size", true)}>
              {sizes.map((s, i) => (
                <option value={i} key={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="pair">
          {[
            ["cpu", "CPU (%)"],
            ["memory", "Memory (%)"],
            ["hours", "Hours (0–730)"],
          ].map(([k, l]) => (
            <label key={k}>
              {l}
              <input
                required
                type="number"
                min={0}
                max={k === "hours" ? 730 : 100}
                {...field(k, true)}
              />
            </label>
          ))}
        </div>
        <p>
          Enter utilization for the selected size. Set hours to 0 to pause.
          Paused resources retain their last readings.
        </p>
        <div className="line">
          <strong>
            {usd(rates[r.type][r.size])}/h · {usd(cost(r))}/mo
          </strong>
          <button className="primary" disabled={duplicate || !r.name.trim()}>
            Apply to draft
          </button>
        </div>
      </form>
    </Dialog>
  );
}
