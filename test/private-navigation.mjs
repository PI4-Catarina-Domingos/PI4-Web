// Standalone client tests. All responses are synthetic and fetch cannot access a server.
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import react from "@vitejs/plugin-react";
import { createServer } from "vite";

const dom = new JSDOM('<div id="root"></div>', { url: "https://local.invalid/admin?view=orders", pretendToBeVisual: true });
globalThis.window = dom.window;
globalThis.document = window.document;
const page = { hasMore: false, nextCursor: null };
const sample = { id: "00000000-0000-4000-8000-000000000001", clinicId: "clinic-a", status: "Aceite",
  doctor: { name: "Teste" }, patient: { name: "Paciente de teste" }, createdAt: "2026-01-01T10:00:00Z", workCount: 1 };
let role = "ADMIN";
const calls = [];
const unexpected = [];
globalThis.fetch = window.fetch = async (input, config) => {
  const { pathname, searchParams } = new URL(input, window.location.origin);
  const path = pathname.replace(/^\/api\/v1\//, "");
  calls.push(path);
  const json = (data) => Response.json({ data, page });
  if (config?.method && config.method !== "GET") throw new Error("Read-only test");
  if (path === "auth/session") return json({ user: { id: role, displayName: "Teste", role, clinicId: role === "CLINIC" ? "clinic-a" : null } });
  if (path === "/api/health") return Response.json({ database: "up", environment: "postgresql-local" });
  if (path === "operations/capabilities") return json({ patientRecords: false, workflow: role === "ADMIN" });
  if (path === "orders") {
    assert.equal(searchParams.has("q"), false);
    return json(Array.from({ length: 16 }, (_, index) => ({ ...sample, id: sample.id.slice(0, -2) + String(index + 1).padStart(2, "0") })));
  }
  if (path === "orders/" + sample.id) return json({ ...sample, works: [] });
  if (path === "work-types") return json([]);
  if (path === "admin/audit") return json([{
    id: "a", entityType: "CLINIC", operation: "UPDATE", changedFields: ["name"],
    actorUserId: "actor", entityId: "entity", occurredAt: sample.createdAt, outcome: "SUCCESS",
  }]);
  unexpected.push(path);
  return new Response(null, { status: 404 });
};

const $ = selector => document.querySelector(selector);
async function waitFor(test, label) {
  const end = Date.now() + 5000;
  while (!test()) {
    if (Date.now() > end) throw new Error("Missing UI data on " + label);
    await new Promise(resolve => setTimeout(resolve, 25));
  }
}

const vite = await createServer({ configFile: false, plugins: [react()],
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true }, appType: "custom" });
let root;
try {
  const { createElement } = await import("react");
  const { createRoot } = await import("react-dom/client");
  const { default: App } = await vite.ssrLoadModule("/src/App.tsx");
  function mount(area) {
    root?.unmount();
    root = createRoot($("#root"));
    root.render(createElement(App, { area }));
  }
  mount("admin");
  await waitFor(() => $(".orders-table tbody tr"), "Pedidos");
  assert.equal(document.querySelectorAll(".orders-table tbody tr").length, 15);
  $(".list-pager button:last-child").click();
  await waitFor(() => document.querySelectorAll(".orders-table tbody tr").length === 1, "Segunda página");
  $(".list-pager button:first-child").click();
  await waitFor(() => document.querySelectorAll(".orders-table tbody tr").length === 15, "Primeira página");
  $(".orders-table tbody tr").click();
  await waitFor(() => $(".detail-hero"), "Detalhe");
  assert.equal(window.location.search, "?view=orders&order=" + sample.id);
  mount("admin");
  await waitFor(() => $(".detail-hero"), "Atualizar detalhe");
  window.history.back();
  await waitFor(() => $(".orders-table"), "Voltar");
  $('.nav-item[aria-label="Auditoria"]').click();
  await waitFor(() => $("tbody")?.textContent.includes("UPDATE"), "Auditoria");
  assert.equal(window.location.search, "?view=audit");
  calls.length = 0;
  role = "COLLABORATOR";
  mount("admin");
  await waitFor(() => document.body.textContent.includes("Sem permissão"), "Colaborador");
  assert.equal(calls.includes("admin/audit"), false);
  assert.equal($('.nav-item[aria-label="Auditoria"]'), null);
  assert.deepEqual(unexpected, []);
  console.log("Private navigation and role boundaries passed");
} finally {
  root?.unmount();
  await vite.close();
  dom.window.close();
}
