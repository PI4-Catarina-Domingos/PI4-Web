// Standalone client tests. All responses are synthetic and fetch cannot access a server.
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import react from "@vitejs/plugin-react";
import { createServer } from "vite";

const dom = new JSDOM('<div id="root"></div>', { url: "https://local.invalid/admin?view=orders", pretendToBeVisual: true });
globalThis.window = dom.window;
globalThis.document = window.document;
let sessionChannel;
window.BroadcastChannel = class {
  constructor() { sessionChannel = this; }
  close() { this.onmessage = null; }
};
const page = { hasMore: false, nextCursor: null };
const sample = { id: "00000000-0000-4000-8000-000000000001", clinicId: "clinic-a", status: "Aceite",
  doctor: { name: "Teste" }, patient: { name: "Paciente de teste" }, createdAt: "2026-01-01T10:00:00Z", workCount: 1 };
let role = "ADMIN";
let revoked = false;
const calls = [];
const unexpected = [];
globalThis.fetch = window.fetch = async (input, config) => {
  const { pathname, searchParams } = new URL(input, window.location.origin);
  const path = pathname.replace(/^\/api\/v1\//, "");
  calls.push(path);
  const json = (data) => Response.json({ data, page });
  if (config?.method && config.method !== "GET") throw new Error("Read-only test");
  if (revoked) return new Response(null, {status: 401});
  if (path === "auth/session") return json({ user: { id: role, displayName: "Teste", role, clinicId: role === "CLINIC" ? "clinic-a" : null } });
  if (path === "/api/health") return Response.json({ database: "up", environment: "postgresql-local" });
  if (path === "operations/capabilities") return json({ patientRecords: false, workflow: role === "ADMIN" });
  if (path === "orders") {
    assert.equal(searchParams.has("q"), false);
    return json(Array.from({ length: 16 }, (_, index) => ({ ...sample, id: sample.id.slice(0, -2) + String(index + 1).padStart(2, "0") })));
  }
  if (path === "clinics/clinic-a") return json({ id: "clinic-a", name: "Clínica teste", active: true });
  if (path === "clinics/reports") return json({ summary: [] });
  if (path === "clinic/doctors") return json([{ id: "test", name: "Médico ativo", specialty: "Especialidade" }]);
  if (path === "orders/" + sample.id) return json({ ...sample, works: role === "CLINIC" ?
    [{ id: "work", typeName: "Tipo de teste", stages: [{ name: "Etapa privada" }] }] : [] });
  if (path === "work-types" || path === "admin/eligibilities") return json([]);
  if (path === "admin/doctors") {
    const next = searchParams.get("cursor") === "15";
    return json({
      doctors: [{ id: "doc", name: next ? "Médico B" : "Médico A", clinics: [], active: true }],
      clinics: [], totals: { all: 16, active: 16, inactive: 0 },
      page: { hasMore: !next, nextCursor: next ? null : "15" },
    });
  }
  if (path === "admin/users" || path === "admin/collaborators") {
    const rows = Array.from({ length: 16 }, (_, id) => ({ id, displayName: "Teste " + id, role: "ADMIN", activeSessions: 0 }));
    return json({
      users: rows, collaborators: rows.map(account => ({ id: account.id, account, profile: { permissions: {} } })),
      clinics: [], availableAccounts: [], totals: { all: 16, active: 16, inactive: 0 },
    });
  }
  if (path === "admin/works") return json([{ id: "work", orderId: sample.id, typeName: "Tipo de teste", stageCount: 1 }]);
  if (path === "works/work/stages") return json([{ id: "stage", name: "Etapa de teste", position: 1 }]);
  if (path === "works/work/events") return json([{
    id:"event", actorId:"operator", operation:"START", occurredAt:sample.createdAt
  }]);
  if (path === "works/work/executions") return json([{ id: "exec", stageId: "stage", status: "IN_PROGRESS", activeSeconds: 3723 }]);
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
  assert.ok($('.nav-item[aria-label="Website"]'));
  $('.nav-item[aria-label="Definições"]').click();
  await waitFor(() => $(".fdi-preview"), "Pré-visualização");
  $(".fdi-preview summary").click();
  const teeth = () => [...document.querySelectorAll(".fdi-teeth button")];
  const pressed = () => document.querySelectorAll('.fdi-teeth button[aria-pressed="true"]');
  assert.equal(teeth().length, 32);
  assert.equal(pressed().length, 0);
  teeth()[0].click();
  await waitFor(() => pressed().length === 1, "Seleção individual");
  assert.equal(pressed()[0].textContent, "18");
  const dentition = $(".fdi-preview select");
  dentition.value = "primary";
  dentition.dispatchEvent(new window.Event("change", { bubbles: true }));
  await waitFor(() => teeth().length === 20, "Dentição decídua");
  assert.equal(pressed().length, 0);
  assert.equal(teeth()[0].textContent, "55");
  assert.equal(teeth()[19].textContent, "75");
  $('.nav-item[aria-label="Trabalhos"]').click();
  await waitFor(() => $("tbody button[aria-expanded]")?.textContent.includes("tempos"), "Produção");
  $("tbody button[aria-expanded]").click();
  await waitFor(()=>$(".os-drawer .os-timeline") && $(".os-drawer")?.textContent.includes("Histórico (1)"), "Histórico de execução");
  assert.match($(".os-drawer").textContent,/operator/);
  await waitFor(() => $(".work-times")?.textContent.includes("01:02:03"), "Tempo ativo");
  assert.match($(".work-times").textContent, /Etapa de teste/);
  for (const label of ["Médicos", "Colaboradores", "Utilizadores"]) {
    $('.nav-item[aria-label="' + label + '"]').click();
    await waitFor(() => $("nav.list-pager")?.getAttribute("aria-label") === label, label);
    $("nav.list-pager button:last-child").click();
    await waitFor(() => $(".admin-users-table")?.textContent.includes(label === "Médicos" ? "Médico B" : "Teste 15"), "Página 2 · " + label);
  }
  calls.length = 0;
  role = "COLLABORATOR";
  mount("admin");
  await waitFor(() => document.body.textContent.includes("Sem permissão"), "Colaborador");
  assert.equal(calls.includes("admin/audit"), false);
  assert.equal($('.nav-item[aria-label="Website"]'), null);
  window.history.replaceState(null, "", "/admin?view=website");
  mount("admin");
  await waitFor(() => document.body.textContent.includes("Sem permissão"), "CMS reservado");
  assert.equal(calls.includes("admin/site"), false);
  assert.equal($('.nav-item[aria-label="Auditoria"]'), null);
  calls.length = 0;
  role = "CLINIC";
  window.history.replaceState(null, "", "/clinic");
  mount("clinic");
  await waitFor(() => $(".clinic-directory")?.textContent.includes("Médico ativo"), "Médicos da clínica");
  $(".clinic-order-row").click();
  await waitFor(() => $(".clinic-timeline")?.textContent.includes("Aceite"), "Acompanhamento");
  assert.equal(window.location.search, "?order=" + sample.id);
  mount("clinic");
  await waitFor(() => $(".clinic-work-list")?.textContent.includes("Tipo de teste"), "Trabalhos da clínica");
  assert.doesNotMatch(document.body.textContent, /Etapa privada/);
  $(".admin-close").click();
  await waitFor(() => !$(".clinic-timeline"), "Fechar detalhe");
  assert.equal(window.location.search, "");
  const foreign = "00000000-0000-4000-8000-000000000099";
  window.history.replaceState(null, "", "/clinic?order=" + foreign);
  mount("clinic");
  await waitFor(() => document.body.textContent.includes("Encomenda indisponível"), "Encomenda fora da clínica");
  assert.equal(calls.includes("orders/" + foreign), false);
  assert.equal(calls.some(path => path.startsWith("admin/") || path.startsWith("works/")), false);
  revoked = true;
  [...document.querySelectorAll("button")].find(button => button.textContent === "Atualizar").click();
  await waitFor(() => $(".login-card input[type=password]"), "Sessão revogada");
  assert.doesNotMatch(document.body.textContent, /Médico ativo|Paciente de teste/);
  revoked = false;
  window.dispatchEvent(new window.PageTransitionEvent("pageshow", { persisted: true }));
  await waitFor(() => $(".clinic-directory")?.textContent.includes("Médico ativo"), "Revalidar ao restaurar");
  role = "ADMIN";
  sessionChannel.onmessage({ data: "changed" });
  await waitFor(() => document.body.textContent.includes("Acesso não autorizado"), "Troca de conta noutro separador");
  assert.doesNotMatch(document.body.textContent, /Médico ativo|Paciente de teste/);
  assert.deepEqual(unexpected, []);
  console.log("Private navigation and role boundaries passed");
} finally {
  root?.unmount();
  await vite.close();
  dom.window.close();
}
