import { rates } from "../shared/engine.js";
const integer = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
const label = (v, max) =>
  typeof v === "string" && v.trim().length > 0 && v.length <= max;
export function validate(data) {
  if (
    !integer(data?.base, 1, 1000000000) ||
    !label(data.title, 48) ||
    !integer(data.budget, 1, 1000000)
  )
    return "Enter a plan name and a whole-dollar budget from $1 to $1,000,000.";
  if (!Array.isArray(data.rows) || data.rows.length > 100)
    return "Maximum 100 resources.";
  const ids = new Set(),
    names = new Set();
  for (const r of data.rows) {
    if (
      typeof r?.id !== "string" ||
      !/^[a-zA-Z0-9-]{1,64}$/.test(r.id) ||
      !label(r.name, 40) ||
      typeof r.type !== "string" ||
      !Object.hasOwn(rates, r.type) ||
      !integer(r.size, 0, 3) ||
      !integer(r.hours, 0, 730) ||
      !integer(r.cpu, 0, 100) ||
      !integer(r.memory, 0, 100)
    )
      return "Invalid resource name, type, size, hours or utilization.";
    const key = r.name.trim().toLowerCase();
    if (ids.has(r.id) || names.has(key))
      return "Resource names and IDs must be unique.";
    ids.add(r.id);
    names.add(key);
  }
}
