import assert from "node:assert/strict";
import test from "node:test";
import { sortOrders } from "../src/orderSort.ts";

const orders = [
  { id: "b", createdAt: "2026-01-01T10:00:00Z", patient: { name: "Ana" } },
  { id: "a", createdAt: "2026-01-01T11:00:00+01:00", patient: { name: "Ana" } },
  { id: "c", createdAt: "2026-02-01T10:00:00Z", patient: { name: "João" } },
  { id: "d", createdAt: "", patient: { name: "Zé" } },
];

test("ordena datas equivalentes de forma estável e deixa datas inválidas no fim", () => {
  assert.deepEqual(sortOrders(orders, "newest").map(o => o.id), ["c", "a", "b", "d"]);
  assert.deepEqual(sortOrders(orders, "oldest").map(o => o.id), ["a", "b", "c", "d"]);
});

test("desempata nomes pelo identificador sem alterar os dados originais", () => {
  assert.deepEqual(sortOrders(orders, "patient").map(o => o.id), ["a", "b", "c", "d"]);
  assert.deepEqual(orders.map(o => o.id), ["b", "a", "c", "d"]);
});
