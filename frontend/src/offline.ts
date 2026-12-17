export function offlineWorker(): ServiceWorkerContainer | undefined {
  if (import.meta.env.MODE !== "web" || window.__TAURI__) return;
  try {
    return navigator.serviceWorker;
  } catch {
    // Some embedded browsers expose the property but throw on access.
    return undefined;
  }
}
