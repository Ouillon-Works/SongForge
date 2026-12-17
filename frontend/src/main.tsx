import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.tsx";
import { offlineWorker } from "./offline";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

const sw = offlineWorker();
if (sw) {
  sw.addEventListener("controllerchange", () => {
    sw.controller?.postMessage({
      type: "seen",
      urls: performance
        .getEntriesByType("resource")
        .filter((r) => /\.(png|webp)$/.test(r.name))
        .map((r) => r.name),
    });
  });
  window.addEventListener(
    "load",
    () => {
      // Private sessions and some embedded browsers disable storage.
      // Do not block the online studio if installation fails.
      void sw
        .register(`${import.meta.env.BASE_URL}sw.js`, {
          updateViaCache: "none",
        })
        .catch(() => {});
    },
    { once: true },
  );
}
