import assert from "node:assert/strict";
import test from "node:test";
import { findOrderCandidates } from "../src/orderCandidates.ts";

const orders = [
  { id: "1", clinicId: "c1", doctor: { name: "Dra. Inês" }, patient: { id: "p1", name: "João" }, createdAt: "2026-01-01" },
  { id: "2", clinicId: "c1", doctor: { name: "Dra. Inês" }, patient: { id: "p1", name: "João" }, createdAt: "2026-02-01" },
  { id: "3", clinicId: "c2", doctor: { name: "Dra. Inês" }, patient: { id: "p1", name: "João" }, createdAt: "2026-03-01" },
];

test("encontra correspondências do mesmo paciente, médico e clínica", () => {
  const input = { clinicId: "c1", doctor: "dra. ines", patientId: "p1", patientName: "" };
  assert.deepEqual(findOrderCandidates(orders, input).map(o => o.id), ["2", "1"]);
});

test("aceita nome livre sem confundir outra clínica", () => {
  const input = { clinicId: "c1", doctor: "Dra. Inês", patientId: "", patientName: "joao" };
  assert.deepEqual(findOrderCandidates(orders, input).map(o => o.id), ["2", "1"]);
});

test("aceita resumos sem ID apenas quando a API filtrou pela ficha", () => {
  const summaries = orders.map(order => ({ ...order, patient: { name: order.patient.name } }));
  const input = { clinicId: "c1", doctor: "Dra. Inês", patientId: "p1", patientName: "" };
  assert.deepEqual(findOrderCandidates(summaries, input).map(o => o.id), []);
  assert.deepEqual(findOrderCandidates(summaries, input, true).map(o => o.id), ["2", "1"]);
});
