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
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const duplicate = rows.some(
    (x) =>
      x.id !== r.id && x.name.toLowerCase() === r.name.trim().toLowerCase(),
  );
  const validateField = (key, value) => {
    switch (key) {
      case "name": {
        const trimmed = String(value).trim();
        if (!trimmed || trimmed.length > 40)
          return "Resource name must be 1-40 characters.";
        if (duplicate)
          return "Name already in use.";
        return undefined;
      }
      case "cpu":
        if (!Number.isInteger(Number(value)) || Number(value) < 0 || Number(value) > 100)
          return "CPU must be 0-100.";
        return undefined;
      case "memory":
        if (!Number.isInteger(Number(value)) || Number(value) < 0 || Number(value) > 100)
          return "Memory must be 0-100.";
        return undefined;
      case "hours":
        if (!Number.isInteger(Number(value)) || Number(value) < 0 || Number(value) > 730)
          return "Hours must be 0-730.";
        return undefined;
      default:
        return undefined;
    }
  };
  const field = (key, numeric = false) => ({
    value: r[key],
    onChange: (e) => {
      const value = numeric && e.target.value !== "" ? Number(e.target.value) : e.target.value;
      set({ ...r, [key]: value });
      setErrors((prev) => {
        const next = { ...prev, [key]: validateField(key, value) };
        return Object.values(next).some(Boolean) ? next : {};
      });
    },
  });
  const invalidName = !r.name.trim() || duplicate;
  const invalidCpu = errors.cpu !== undefined;
  const invalidMemory = errors.memory !== undefined;
  const invalidHours = errors.hours !== undefined;
  const hasErrors = invalidName || invalidCpu || invalidMemory || invalidHours;
  function submit(e) {
    e.preventDefault();
    if (hasErrors) return;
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
        {errors.name && <p role="alert">{errors.name}</p>}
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
              {errors[k] && <p role="alert">{errors[k]}</p>}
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
          <button
            className="primary"
            disabled={hasErrors || duplicate || !r.name.trim()}
          >
            Apply to draft
          </button>
        </div>
      </form>
    </Dialog>
  );
}
