// Palette for the Design panel. The key is what gets saved with the form.
export const DESIGN_COLORS = [
  { key: "white", label: "White", hex: "#ffffff" },
  { key: "blue", label: "Blue", hex: "#e3eefa" },
  { key: "green", label: "Green", hex: "#dff2e3" },
  { key: "lavender", label: "Lavender", hex: "#ebe6f7" },
  { key: "peach", label: "Peach", hex: "#fbe6da" },
];

// Unknown or missing keys fall back to white
export function findColor(key) {
  return DESIGN_COLORS.find((c) => c.key === key) ?? DESIGN_COLORS[0];
}
