import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/space-grotesk/500.css";
import "@fontsource/space-grotesk/600.css";
import "@fontsource/space-grotesk/700.css";
import "./styles/global.css";
import ThemeMode from "./ThemeMode";
import App from "./App.jsx";
import AuthGate from "./components/AuthGate";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <ThemeMode>
      <AuthGate>
        <App />
      </AuthGate>
    </ThemeMode>
  </StrictMode>,
);
