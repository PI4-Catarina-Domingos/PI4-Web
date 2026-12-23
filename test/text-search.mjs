import assert from "node:assert/strict";
import test from "node:test";
import { matchesSearch, normalizeSearch } from "../src/textSearch.ts";

test("ignora acentos, maiúsculas e espaços exteriores", () => {
  assert.equal(normalizeSearch("  CLÍNICA São João  "), normalizeSearch("clinica sao joao"));
  assert.equal(normalizeSearch("Revisão").includes(normalizeSearch("revisao")), true);
});

test("aceita campos opcionais ausentes", () => {
  assert.equal(normalizeSearch(null), "");
  assert.equal(normalizeSearch(undefined), "");
});

test("combina termos de campos diferentes", () => {
  const fields = ["João Silva", "Clínica Norte", null];
  assert.equal(matchesSearch("norte joao", fields), true);
  assert.equal(matchesSearch("joao sul", fields), false);
  assert.equal(matchesSearch("  ", fields), true);
});
