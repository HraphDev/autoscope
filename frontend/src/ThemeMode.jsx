import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { flushSync } from "react-dom";
import { ThemeProvider } from "@mui/material/styles";
import CssBaseline from "@mui/material/CssBaseline";
import { makeTheme } from "./theme";

const Ctx = createContext(null);
export const useThemeMode = () => useContext(Ctx);

function initial() {
  try { const s = localStorage.getItem("mode"); if (s === "dark" || s === "light") return s; } catch {}
  return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
}

export default function ThemeMode({ children }) {
  const [mode, setMode] = useState(initial);
  useEffect(() => {
    document.documentElement.dataset.theme = mode;
    try { localStorage.setItem("mode", mode); } catch {}
  }, [mode]);
  const theme = useMemo(() => makeTheme(mode), [mode]);

  const toggle = (e) => {
    const next = mode === "dark" ? "light" : "dark";
    const apply = () => { document.documentElement.dataset.theme = next; setMode(next); };
    if (!document.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return apply();
    const x = e.clientX, y = e.clientY;
    document.startViewTransition(() => flushSync(apply)).ready.then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(150% at ${x}px ${y}px)`] },
        { duration: 600, easing: "ease-in-out", pseudoElement: "::view-transition-new(root)" });
    });
  };

  return (
    <Ctx.Provider value={{ mode, toggle }}>
      <ThemeProvider theme={theme}><CssBaseline />{children}</ThemeProvider>
    </Ctx.Provider>
  );
}
