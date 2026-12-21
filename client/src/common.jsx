import React from "react";
import { Server, Database, Layers3 } from "lucide-react";
export const usd = (n) =>
  (n / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
export const kinds = { Compute: Server, Database, Cache: Layers3 };
export function Icon({ type }) {
  const Symbol = kinds[type];
  return (
    <i className={type}>
      <Symbol size={18} />
    </i>
  );
}
export async function api(body) {
  const res = await fetch(
    "/api/plans",
    body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {},
  );
  const data = await res.json();
  if (!res.ok) {
    const err = Error(data.error);
    err.field = data.field;
    throw err;
  }
  return data;
}
