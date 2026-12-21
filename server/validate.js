import { rates } from "../shared/engine.js";
const integer = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
const label = (v, max) =>
  typeof v === "string" && v.trim().length > 0 && v.length <= max;
export function validate(data) {
  if (!integer(data?.base, 1, 1000000000))
    return { field: "base", message: "Enter a valid plan ID (1-1,000,000,000)." };
  if (!label(data.title, 48))
    return { field: "title", message: "Plan name must be 1-48 characters." };
  if (!integer(data.budget, 1, 1000000))
    return { field: "budget", message: "Budget must be a whole dollar amount 1-1,000,000." };
  if (!Array.isArray(data.rows) || data.rows.length > 100)
    return { field: "rows", message: "Maximum 100 resources." };
  const ids = new Set(),
    names = new Set();
  for (const r of data.rows) {
    if (
      typeof r?.id !== "string" ||
      !/^[a-zA-Z0-9-]{1,64}$/.test(r.id)
    )
      return {
        field: "id",
        message: "Resource ID must be 1-64 alphanumeric characters or hyphens.",
      };
    if (!label(r.name, 40))
      return { field: "name", message: "Resource name must be 1-40 characters." };
    if (typeof r.type !== "string" || !Object.hasOwn(rates, r.type))
      return {
        field: "type",
        message: "Invalid service type. Choose Compute, Database, or Cache.",
      };
    if (!integer(r.size, 0, 3))
      return { field: "size", message: "Size must be 0-3 (Small-Medium-Large-XL)." };
    if (!integer(r.hours, 0, 730))
      return { field: "hours", message: "Hours must be 0-730." };
    if (!integer(r.cpu, 0, 100))
      return { field: "cpu", message: "CPU must be 0-100." };
    if (!integer(r.memory, 0, 100))
      return { field: "memory", message: "Memory must be 0-100." };
    const key = r.name.trim().toLowerCase();
    if (ids.has(r.id) || names.has(key))
      return { field: "duplicate", message: "Resource names and IDs must be unique." };
    ids.add(r.id);
    names.add(key);
  }
}
