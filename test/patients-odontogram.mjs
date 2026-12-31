// Standalone patient details and FDI odontogram client test.
// All responses are synthetic and fetch cannot access a live server.
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import react from "@vitejs/plugin-react";
import { createServer } from "vite";

const dom = new JSDOM('<div id="root"></div>', { url: "https://local.invalid/admin?view=patients", pretendToBeVisual: true });
globalThis.window = dom.window;
globalThis.document = window.document;
window.BroadcastChannel = class {
  close() {}
};

const page = { hasMore: false, nextCursor: null };
const patientId = "00000000-0000-4000-8000-000000000101";
const clinicId = "00000000-0000-4000-8000-000000000010";
const orderId = "00000000-0000-4000-8000-000000000201";
const workId = "00000000-0000-4000-8000-000000000301";

let patients = [];
let patientTeeth = [];
let workTeeth = [];

globalThis.fetch = window.fetch = async (input, config = {}) => {
  const { pathname } = new URL(input, window.location.origin);
  const p = pathname.replace(/^\/api\/v1\//, "");
  const method = (config.method || "GET").toUpperCase();
  const body = config.body ? JSON.parse(config.body) : null;
  const json = (data, status = 200) => Response.json({ data, page }, { status });

  if (p === "auth/session") return json({ user: { id: "u1", displayName: "Admin", role: "ADMIN", clinicId: null } });
  if (p === "auth/csrf") return Response.json({ csrfToken: "test-csrf" });
  if (p === "/api/health") return Response.json({ database: "up", environment: "postgresql-local" });
  if (p === "operations/capabilities") return json({ patientRecords: true, workflow: true });
  if (p === "odontogram/capabilities") {
    return json({ patientRecords: true, patientDetails: true, odontogram: true, odontogramWritesEnabled: true });
  }
  if (p === "clinics") return json([{ id: clinicId, name: "Clínica Viseu", active: true }]);
  if (p === "patients") return json([]);
  if (p === "patient-records" && method === "GET") return json(patients);
  if (p === "patient-records" && method === "POST") {
    const created = {
      id: patientId,
      clinicId: body.clinicId,
      name: body.name,
      active: true,
      revision: 1,
      gender: body.gender ?? null,
      age: body.age ?? null,
      birthDate: body.birthDate ?? null,
      phone: body.phone ?? null,
      email: body.email ?? null,
      nif: body.nif ?? null,
      notes: body.notes ?? null,
    };
    patients = [created];
    return json(created, 201);
  }
  if (p === `patient-records/${patientId}/odontogram` && method === "GET") {
    return json({ patientId, teeth: patientTeeth, workTeeth: [] });
  }
  if (p === `patient-records/${patientId}/odontogram` && method === "PUT") {
    patientTeeth = body.teeth.map(t => ({
      fdiCode: typeof t === "number" ? t : t.fdiCode,
      status: typeof t === "number" ? "INTERVENED" : (t.status || "INTERVENED"),
      notes: typeof t === "number" ? null : (t.notes ?? null),
      dentition: (typeof t === "number" ? t : t.fdiCode) >= 50 ? "PRIMARY" : "PERMANENT",
      arch: "UPPER",
      updatedAt: "2026-12-23T00:00:00Z",
    }));
    return json({ patientId, teeth: patientTeeth, workTeeth: [] });
  }
  if (p === `orders/${orderId}` && method === "GET") {
    return json({
      id: orderId, clinicId, clinicName: "Clínica Viseu", status: "Novo",
      doctor: { name: "Dr. João" }, patient: { name: "Maria Silva", id: patientId },
      createdAt: "2026-12-23T00:00:00Z",
      works: [{ id: workId, workTypeId: "wt1", typeName: "Coroa", stages: [{ id: "s1", position: 1, name: "Gesso" }] }],
    });
  }
  if (p === "work-types") return json([]);
  if (p === `works/${workId}/odontogram` && method === "GET") {
    return json({ workId, teeth: workTeeth });
  }
  if (p === `works/${workId}/odontogram` && method === "PUT") {
    workTeeth = body.teeth.map(t => ({
      fdiCode: typeof t === "number" ? t : t.fdiCode,
      notes: typeof t === "number" ? null : (t.notes ?? null),
      dentition: "PERMANENT",
      arch: "UPPER",
    }));
    return json({ workId, teeth: workTeeth });
  }
  return new Response(null, { status: 404 });
};

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
async function waitFor(fn, label) {
  const end = Date.now() + 5000;
  while (!fn()) {
    if (Date.now() > end) throw new Error("Timeout waiting for: " + label);
    await new Promise(r => setTimeout(r, 25));
  }
}

function setInput(el, val) {
  const proto = el.tagName === "SELECT"
    ? window.HTMLSelectElement.prototype
    : el.tagName === "TEXTAREA"
      ? window.HTMLTextAreaElement.prototype
      : window.HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(proto, "value").set;
  setter.call(el, val);
  el.dispatchEvent(new window.Event("input", { bubbles: true }));
  el.dispatchEvent(new window.Event("change", { bubbles: true }));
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
  root = createRoot($("#root"));
  root.render(createElement(App, { area: "admin" }));

  await waitFor(() => $$("button").some(b=>b.textContent==="Nova ficha"), "Patient list");
  $$("button").find(b=>b.textContent==="Nova ficha").click();
  await waitFor(() => $$("label").some(l => l.textContent.includes("NIF")), "Patient details form");
  const findControl = labelText => {
    const lbl = $$("label").find(l => l.textContent.trim().startsWith(labelText));
    return lbl.querySelector("input, select, textarea");
  };

  setInput(findControl("Clínica"), clinicId);
  setInput(findControl("Nome do paciente"), "Maria Silva");
  setInput(findControl("Sexo"), "Feminino");
  setInput(findControl("Idade"), "58");
  setInput(findControl("NIF"), "234567891");
  setInput(findControl("Telefone"), "+351 912345678");
  setInput(findControl("Email"), "maria@exemplo.pt");
  setInput(findControl("Notas clínicas"), "Bruxismo");
  $$("button").find(b => b.textContent.trim() === "Criar ficha").click();

  await waitFor(() => document.body.textContent.includes("Maria Silva") && document.body.textContent.includes("58 anos"), "Created patient in table");

  $$("button").find(b => b.textContent.trim() === "Ficha e odontograma").click();
  await waitFor(() => $(".patient-detail-card") && $$(".fdi-teeth button").length === 32, "Patient odontogram loaded");

  $$(".fdi-teeth button").find(b => b.textContent === "11").click();
  const dentitionSelect = $(".patient-detail-card select");
  setInput(dentitionSelect, "primary");
  await waitFor(() => $$(".fdi-teeth button").length === 20, "Primary dentition");
  $$(".fdi-teeth button").find(b => b.textContent === "51").click();

  await waitFor(() => $$(".tooth-note-row").length === 2, "Both permanent 11 and primary 51 preserved");
  $$(".patient-detail-card button").find(b => b.textContent.trim() === "Guardar odontograma").click();
  await waitFor(() => document.body.textContent.includes("Odontograma guardado."), "Saved patient odontogram");
  assert.deepEqual(patientTeeth.map(t => t.fdiCode), [11, 51]);

  window.history.replaceState(null, "", `/admin?view=orders&order=${orderId}`);
  window.dispatchEvent(new window.PopStateEvent("popstate"));
  await waitFor(() => document.body.textContent.includes("Coroa") && $$("button").some(b => b.textContent.trim() === "Ver odontograma"), "Order detail with work odontogram toggle");
  $$("button").find(b => b.textContent.trim() === "Ver odontograma").click();
  await waitFor(() => $$(".fdi-teeth button").length === 32, "Work odontogram loaded");
  $$(".fdi-teeth button").find(b => b.textContent === "21").click();
  await waitFor(() => $$('.fdi-teeth button[aria-pressed="true"]').length === 1, "Tooth 21 pressed");
  $$(".fdi-section button").find(b => b.textContent.trim() === "Guardar odontograma").click();
  await waitFor(() => document.body.textContent.includes("Odontograma do trabalho guardado."), "Saved work odontogram");
  assert.deepEqual(workTeeth.map(t => t.fdiCode), [21]);

  console.log("Patient details and FDI odontogram tests passed");
} finally {
  root?.unmount();
  await vite.close();
  dom.window.close();
}
