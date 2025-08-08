// src/hooks/useFonts.js
import { useEffect, useState } from "react";
import { ensureFontLoaded, primaryFromFamily, preconnectGoogleFonts } from "../utils/fonts";

preconnectGoogleFonts();

const WEIGHTS_TO_LOAD = ["400", "600", "700"];

export default function useFonts(objects) {
  const [fontTick, setFontTick] = useState(0);

  useEffect(() => {
    const families = Array.from(
      new Set(
        objects
          .filter((o) => o.type === "text" || o.type === "dataBox")
          .map((o) => o.fontFamily)
          .filter(Boolean),
      ),
    );
    families.forEach(ensureFontLoaded);

    if (document.fonts?.load && families.length) {
      Promise.all(
        families.map((fam) => {
          const name = primaryFromFamily(fam);
          return Promise.all(WEIGHTS_TO_LOAD.map((w) => document.fonts.load(`${w} 16px '${name}'`)));
        }),
      )
        .then(() => setFontTick((t) => t + 1))
        .catch(() => {});
    }
  }, [objects]);

  return fontTick;
}
