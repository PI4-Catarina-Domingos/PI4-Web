// Invoked by PI4-Django/scripts/test-core-postgres.py --web on a disposable server.
import assert from "node:assert/strict";
import { api } from "../src/api.ts";
import { login, currentSession, logout } from "../src/auth.ts";
import { createClinic, listClinics, getClinicReports, updateClinic } from "../src/clinicas/clinicsApi.ts";
import { createOrder, getOrder, listOrders, addOrderWork, listWorkTypes, saveType, statistics, associateClinic } from "../src/ordersApi.ts";

const base = process.env.PI4_TEST_ORIGIN;
assert.match(base, /^http:\/\/127\.0\.0\.1:\d+$/);
const cookies = new Map();
const transport = globalThis.fetch;
globalThis.fetch = async (path, init) => {
  const headers = new Headers(init.headers);
  headers.set("Cookie", Array.from(cookies, ([key, value]) => key + "=" + value).join("; "));
  headers.set("Origin", base);
  const response = await transport(new URL(path, base), { ...init, headers, redirect: "error" });
  for (const header of response.headers.getSetCookie()) {
    const [key, value] = header.split(";")[0].split("=");
    cookies.set(key, value);
  }
  return response;
};

await login(process.env.PI4_TEST_EMAIL, process.env.PI4_TEST_PASSWORD);
assert.equal((await currentSession()).role, "ADMIN");
const clinic = await createClinic({ name: "Teste da Web" });
await updateClinic(clinic.id, { address: "Rua de Teste" });
assert.ok((await listClinics()).some(row => row.id === clinic.id && row.address === "Rua de Teste"));
const type = await saveType("", { name: "Tipo Web", active: true, stages: ["Preparar", "Rever"] });
const order = await createOrder({ doctor: { name: "Dra. Teste" }, patient: { name: "Paciente sintético" } });
assert.equal(order.status, "Novo");
await associateClinic(order.id, clinic.id);
const work = await api.criarTrabalho(order.id, type.id);
assert.equal((await api.listarTrabalhos(work.id))[0].orderId, order.id);
assert.equal((await api.listarTrabalhos(order.id))[0].stageCount, 2);
assert.deepEqual((await api.etapas(work.id)).map(stage => stage.name), ["Preparar", "Rever"]);
await saveType(type.id, { active: false, stages: ["Substituir"] });
assert.equal((await listWorkTypes()).some(item => item.id === type.id), false);
assert.equal((await api.listarTipos()).find(item => item.id === type.id).active, false);
await assert.rejects(addOrderWork(order.id, type.id), error => error.status === 422);
assert.deepEqual((await getOrder(order.id)).works[0].stages.map(s => s.name), ["Preparar", "Rever"]);
assert.equal((await listOrders(clinic.id))[0].workCount, 1);
assert.equal((await getClinicReports({ clinicId: clinic.id })).summary[0].totalWorks, 1);
assert.ok((await statistics()).orders > 0);
await import("./navigation.mjs");
await logout();
await assert.rejects(listOrders(), error => error.status === 401);
console.log("Web HTTP contract passed");
