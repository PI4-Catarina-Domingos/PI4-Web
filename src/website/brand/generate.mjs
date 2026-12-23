// Local proofs only. Preserve the source viewBox, lettering positions, glyphs and paths.
import { readFileSync, writeFileSync } from "node:fs"
import assert from "node:assert/strict"
import { JSDOM } from "jsdom"

const original = readFileSync(new URL("../../../1x/LogoPI4.trans.svg", import.meta.url), "utf8")
const parse = xml => new JSDOM(xml, { contentType: "image/svg+xml" }).window.document
function geometry(svg) {
  const doc = parse(svg)
  assert.equal(doc.querySelectorAll("rect, script, foreignObject, image").length, 0)
  return [doc.documentElement.getAttribute("viewBox"), doc.querySelector("text").outerHTML,
    ...Array.from(doc.querySelectorAll("path"), path => path.outerHTML)]
}
const before = geometry(original)
assert.equal(before.length, 7)
for (const [file, color, mono] of [
  ["branco", "#ffffff", true],
  ["preto", "#000000", true],
  ["dourado-branco", "#ffffff", false],
]) {
  const proof = original.replace(/\r\n/g, "\n")
    .replace(/<metadata>[\s\S]*?<\/metadata>/, "\n  <title>Catarina Domingos</title>\n  <desc>Prova de cor. Desenho de Ana Costa.</desc>")
    .replace(".cls-4 {", ".cls-4 {\n        fill: " + color + ";")
    .replace(/fill: url\(#Gradiente_sem_nome_806(?:-\d)?\);/g, match => mono ? "fill: " + color + ";" : match)
  assert.deepEqual(geometry(proof), before)
  const target = new URL(file + ".svg", import.meta.url)
  if (process.argv.includes("--write")) writeFileSync(target, proof)
  assert.equal(readFileSync(target, "utf8").replace(/\r\n/g, "\n"), proof)
}
console.log("Três provas SVG verificadas com a geometria e o lettering originais.")
