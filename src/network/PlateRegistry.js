import { plateEndpoint } from "../config.js";
export const plateText = (value) =>
  Array.from(
    String(value ?? "")
      .normalize("NFKC")
      .replace(/[\p{Cc}\p{Cf}]/gu, "")
      .trim()
      .toUpperCase(),
  )
    .slice(0, 8)
    .join("") || "SHIFT";
export function availablePlate(text, taken) {
  const base = plateText(text);
  let plate = base;
  for (let n = 2; taken.has(plate); n++) {
    const suffix = "-" + n;
    plate =
      Array.from(base)
        .slice(0, 8 - suffix.length)
        .join("") + suffix;
  }
  return plate;
}
// Retain claim order across telemetry refreshes, including changes to an existing plate.
export class PlateRegistry {
  claims = new Map();
  resolve(people) {
    for (const [id, c] of this.claims)
      if (!people.has(id) || plateText(people.get(id).requested) !== c.text)
        this.claims.delete(id);
    for (const [id, d] of people)
      if (!this.claims.has(id))
        this.claims.set(id, { text: plateText(d.requested) });
    const priority = (id) => people.get(id).priority || 0;
    const used = new Set([...this.claims.values()].map((c) => c.text));
    const awarded = new Set();
    for (const [id, c] of [...this.claims].sort(
      ([a], [b]) => priority(b) - priority(a),
    )) {
      const d = people.get(id);
      d.plate = awarded.has(c.text) ? availablePlate(c.text, used) : c.text;
      awarded.add(c.text);
      used.add(d.plate);
    }
  }
}
// Conditional create is atomic even if two visitors submit at the same time.
export async function globalClaim(
  text,
  endpoint = plateEndpoint,
  storage,
  request = fetch,
) {
  if (!endpoint) return "local";
  storage ??= localStorage;
  const key = Array.from(new TextEncoder().encode(plateText(text)), (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
  const url = endpoint.replace(/\/+$/, "") + "/plates/" + key + ".json";
  let id = storage.getItem("shift-claim-id");
  if (!id) {
    id = crypto.randomUUID();
    storage.setItem("shift-claim-id", id);
  }
  const read = await request(url);
  if (!read.ok) throw Error("Registry unavailable");
  const existing = await read.json();
  if (existing !== null) return existing === id ? "verified" : "taken";
  const result = await request(url, {
    method: "PUT",
    headers: { "If-Match": "null_etag", "Content-Type": "application/json" },
    body: JSON.stringify(id),
  });
  if (result.status === 412) return "taken";
  if (!result.ok) throw Error("Claim failed");
  return "verified";
}
