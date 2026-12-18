// Physics and rewards depend only on the host's choice. Rendering can be scaled locally.
export const conditions = {
  dry: {
    label: "Dry / Clear",
    payout: 1,
    sunlight: 2.1,
    grip: 1,
    braking: 1,
    fog: 0.0045,
  },
  damp: {
    label: "Damp / Overcast",
    payout: 1.2,
    sunlight: 1.85,
    grip: 0.88,
    braking: 0.92,
    fog: 0.0075,
  },
  wet: {
    label: "Wet / Rain",
    payout: 1.4,
    sunlight: 1.6,
    grip: 0.66,
    braking: 0.78,
    fog: 0.0095,
  },
};
export function conditionKey(value) {
  return Object.hasOwn(conditions, value) ? value : "dry";
}
export function roadEffects(condition, graphics) {
  const enabled = graphics.weather !== "off";
  return {
    rain: condition === "wet" && enabled,
    reflections: condition !== "dry" && enabled,
    minimal: graphics.weather === "minimal" || condition === "damp",
  };
}
