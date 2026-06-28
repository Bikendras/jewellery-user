export const theme = {
  colors: {
    background: "#fcf9f4",
    surface: "#ffffff",
    text: "#56544e",
    mutedText: "#56544e",
    gold: "#b68b3d",
    goldSoft: "#d9c29a",
    border: "#ece2d3",
    shadow: "rgba(34, 20, 8, 0.08)",
  },
  fonts: {
    primary: '"Fraunces", serif',
  },
} as const;

export type Theme = typeof theme;
