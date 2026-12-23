import assert from "node:assert/strict";
import test from "node:test";
import { filterWorks } from "../src/workSearch.ts";

const works = [
  { id: "T1", orderId: "P1", typeName: "Coroa" },
  { id: "T2", orderId: "P2", typeName: "Prótese" },
  { id: "T3", orderId: "P3", typeName: "Molde" },
];
const orders = new Map([
  ["P1", { status: "Novo", patient: { name: "João Silva" }, clinicName: "Clínica Norte", doctor: { name: "Inês" } }],
  ["P2", { status: "Aceite", patient: { name: "Ana" }, clinicName: null, doctor: { name: "Pedro" } }],
]);

test("pesquisa pelo pedido associado sem acentos", () => {
  for (const query of [" joao ", "clinica norte", "INES"]) {
    assert.deepEqual(filterWorks(works, orders, query, "").map(work => work.id), ["T1"]);
  }
});

test("combina estado e pesquisa e tolera pedidos em falta", () => {
  assert.deepEqual(filterWorks(works, orders, "protes", "Aceite").map(work => work.id), ["T2"]);
  assert.deepEqual(filterWorks(works, orders, "molde", "").map(work => work.id), ["T3"]);
  assert.deepEqual(filterWorks(works, orders, "molde", "Novo"), []);
});
