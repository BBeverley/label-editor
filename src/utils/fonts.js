// src/utils/fonts.js
export const FONTS = [
  { label: "Arial", family: "Arial, Helvetica, sans-serif", google: false },
  { label: "Helvetica", family: "Helvetica, Arial, sans-serif", google: false },
  { label: "Times New Roman", family: "'Times New Roman', Times, serif", google: false },
  { label: "Georgia", family: "Georgia, serif", google: false },
  { label: "Courier New", family: "'Courier New', Courier, monospace", google: false },
  { label: "Roboto", family: "'Roboto', Arial, sans-serif", google: true, googleQuery: "Roboto:wght@400;500;700" },
  { label: "Montserrat", family: "'Montserrat', Arial, sans-serif", google: true, googleQuery: "Montserrat:wght@400;600;700" },
  { label: "Open Sans", family: "'Open Sans', Arial, sans-serif", google: true, googleQuery: "Open+Sans:wght@400;600;700" },
  { label: "Poppins", family: "'Poppins', Arial, sans-serif", google: true, googleQuery: "Poppins:wght@400;600;700" },
];

export const DEFAULT_FONT_FAMILY = FONTS[0].family;

export function ensureFontLoaded(family) {
  const item =
    FONTS.find((f) => family && f.family.startsWith(`'${f.label}'`)) ||
    FONTS.find((f) => f.family === family);
  if (!item || !item.google) return;

  const id = `gf-${item.label.split(" ").filter(Boolean).join("-")}`;
  if (document.getElementById(id)) return;

  const link = document.createElement("link");
  link.id = id;
  link.rel = "stylesheet";
  link.href = `https://fonts.googleapis.com/css2?family=${item.googleQuery}&display=swap`;
  document.head.appendChild(link);
}

// Speed up GF loads
export function preconnectGoogleFonts() {
  if (typeof document === "undefined") return;
  const add = (rel, href, attrs = {}) => {
    const key = `pre-${href}`;
    if (!document.querySelector(`link[data-k='${key}']`)) {
      const l = document.createElement("link");
      l.setAttribute("data-k", key);
      l.rel = rel;
      l.href = href;
      Object.entries(attrs).forEach(([k, v]) => l.setAttribute(k, v));
      document.head.appendChild(l);
    }
  };
  add("preconnect", "https://fonts.googleapis.com");
  add("preconnect", "https://fonts.gstatic.com", { crossorigin: "" });
}

export const primaryFromFamily = (fam) =>
  (fam?.match(/'([^']+)'/)?.[1]) || (fam?.split(",")[0] || "").trim();
