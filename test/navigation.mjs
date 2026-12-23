// Render the authenticated application against the same disposable Django session.
import assert from "node:assert/strict";
import { login, logout } from "../src/auth.ts";
import { JSDOM } from "jsdom";
import { capabilities } from "../src/operationsApi.ts";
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
  document.querySelector('.nav-item[aria-label="Auditoria"]').click();
  await waitFor("Auditoria", () => document.querySelector("tbody")?.textContent.includes("CREATE"));
  assert.equal(window.location.search, "?view=audit");
  const {workflow} = await capabilities();
  document.querySelector('.nav-item[aria-label="Pacientes"]').click();
  await waitFor("Pacientes", () => document.body.textContent.includes("Paciente sintético"));
  if (workflow) {
    await waitFor("Fichas", () => document.body.textContent.includes("Nome retificado"));
    document.querySelector('.nav-item[aria-label="Pedidos"]').click();
    await waitFor("Pedidos", () => document.querySelector("tbody")?.textContent.includes("Paciente sintético"));
    Array.from(document.querySelectorAll("tbody tr")).find(tr => tr.textContent.includes("Paciente sintético")).click();
    await waitFor("Detalhe", () => document.querySelector(".op-panel button[aria-expanded]"));
    document.querySelector(".op-panel button[aria-expanded]").click();
    await waitFor("Acompanhamento", () => document.body.textContent.includes("Nota da Web"));
    assert.match(document.body.textContent, /teste.pdf/);
    assert.match(document.querySelector(".work-times").textContent, /Tempo ativo total/);
    assert.match(window.location.search, /^\?view=orders&order=[0-9a-f-]{36}$/);
    assert.doesNotMatch(document.body.textContent, /Adicionar trabalho/);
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
  await waitFor("Médicos da clínica", () => document.querySelector(".clinic-directory")?.textContent.includes("Dra. Clínica A"));
  assert.doesNotMatch(document.body.textContent, /Dra\. Clínica B/);
  if (workflow) {
    await waitFor("Ficha da clínica", () => document.querySelector(".op-panel .op-tools button"));
    document.querySelector(".op-panel .op-tools button").click();
    await waitFor("Encomenda da ficha", () => document.querySelector(".op-panel td p button"));
    document.querySelector(".op-panel td p button").click();
  } else {
    document.querySelector("button.clinic-order-row").click();
  }
  await waitFor("Trabalhos da clínica", () => document.body.textContent.includes("Trabalho A"));
  assert.doesNotMatch(document.body.textContent, /Paciente B|Paciente sintético|Trabalho B|Etapa interna|Nota da Web|teste.pdf/);
  assert.ok(document.querySelector(".clinic-timeline"));
  assert.match(window.location.search, /^\?order=[0-9a-f-]{36}$/);
  console.log("React navigation passed for ADMIN and CLINIC");
} finally {
  root?.unmount();
  await vite.close();
  dom.window.close();
}
