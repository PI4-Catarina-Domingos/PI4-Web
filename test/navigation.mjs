// Render the authenticated application against the same disposable Django session.
import assert from "node:assert/strict";
import { login, logout } from "../src/auth.ts";
import { JSDOM } from "jsdom";
import { createServer } from "vite";
import react from "@vitejs/plugin-react";

const dom = new JSDOM("<div id='root'></div>", {
  url: process.env.PI4_TEST_ORIGIN + "/admin",
  pretendToBeVisual: true,
});
globalThis.window = dom.window;
globalThis.document = window.document;
window.fetch = globalThis.fetch;

async function waitFor(label, check) {
  const end = Date.now() + 10000;
  while (!check()) {
    if (Date.now() > end) throw new Error("Missing UI data on " + label);
    await new Promise(resolve => setTimeout(resolve, 25));
  }
}

const vite = await createServer({
  configFile: false,
  plugins: [react()],
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
  appType: "custom",
});
let root;
try {
  const { createElement } = await import("react");
  const { createRoot } = await import("react-dom/client");
  const { default: App } = await vite.ssrLoadModule("/src/App.tsx");
  root = createRoot(document.querySelector("#root"));
  root.render(createElement(App, { area: "admin" }));
  await waitFor("Dashboard", () => Number(document.querySelector(".kpi-card strong")?.textContent) > 0);
  for (const [label, expected] of [
    ["Pedidos", "Paciente sintético"],
    ["Trabalhos", "Tipo Web"],
    ["Tipos de trabalho", "Tipo Web"],
  ]) {
    document.querySelector('.nav-item[aria-label="' + label + '"]').click();
    await waitFor(label, () =>
      document.querySelector(".page h1")?.textContent === label &&
      document.querySelector("tbody")?.textContent.includes(expected));
  }
  root.unmount();
  root = null;
  await logout();
  const clinic = await login(process.env.PI4_TEST_CLINIC, process.env.PI4_TEST_PASSWORD);
  assert.equal(clinic.role, "CLINIC");
  window.history.replaceState(null, "", "/clinic");
  root = createRoot(document.querySelector("#root"));
  root.render(createElement(App, { area: "clinic" }));
  await waitFor("Portal da Clínica", () => document.body.textContent.includes("Paciente A"));
  assert.doesNotMatch(document.body.textContent, /Paciente B|Paciente sintético/);
  console.log("React navigation passed for ADMIN and CLINIC");
} finally {
  root?.unmount();
  await vite.close();
  dom.window.close();
}
