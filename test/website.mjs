// Run with Node 24. This fixture never contacts Django, storage or a browser network.
import assert from "node:assert/strict"
import { JSDOM } from "jsdom"
import { createServer } from "vite"
import react from "@vitejs/plugin-react"
import { contentError, defaultSite, mediaPath, safeLink } from "../src/website/content.ts"

const sample = "/api/v1/public/media/34567890-5678-4890-8234-567890123456"
assert.equal(mediaPath(sample, true), sample.replace("/public/media/", "/admin/site/media/"))
assert.equal(mediaPath(sample + "/../private", false), "")
assert.equal(mediaPath("/api/v1/admin/site/media/" + sample.split("/").pop(), false), "")
assert.equal(mediaPath("https://example.test/a.jpg", false), "")
for (const unsafe of ["javascript:alert(1)", "data:text/html,test", "https://a:b@example.test/", "//example.test",
    "https://example.test/%0a", "mailto:a@example.test?body=secret", "http://example.test", "tel:123#x"]) {
  assert.equal(safeLink(unsafe), "")
}
for (const safe of ["tel:+123456789", "https://example.test/", "mailto:a@example.test"]) {
  assert.equal(safeLink(safe), safe)
}
assert.equal(contentError(defaultSite), "")
assert.ok(contentError({ ...defaultSite, name: "<script>" }))
assert.ok(contentError({ ...defaultSite, sections: [{ kind: "__proto__" }] }))

const dom = new JSDOM("<head><meta property='og:title'></head><body><div id='root'></div></body>", {
  url: "https://site.test/", pretendToBeVisual: true,
})
globalThis.window = dom.window
globalThis.document = window.document
globalThis.Element = window.Element
globalThis.IS_REACT_ACT_ENVIRONMENT = true
window.confirm = () => true
window.HTMLDialogElement.prototype.showModal = function () { this.open = true }
window.HTMLDialogElement.prototype.close = function () { this.open = false }
const { act, createElement } = await import("react")
const { createRoot } = await import("react-dom/client")
const vite = await createServer({
  configFile: false, plugins: [react()],
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true }, appType: "custom",
})
const root = createRoot(document.querySelector("#root"))
const response = data => Response.json({ data })
const history = []
const revisions = []
let publishedVersion = null
let conflict = false
let publicOnly = false
let unavailable = false
let requests = 0
function state() {
  return response({ history, publishedVersion, version: revisions.length, content: revisions.at(-1) || null })
}
globalThis.fetch = async (path, init = {}) => {
  requests++
  if (publicOnly) {
    assert.equal(path, "/api/v1/public/site")
    assert.equal(init.credentials, "omit")
    if (unavailable) return Response.json({}, { status: 503 })
    return response(revisions[publishedVersion - 1])
  }
  if (path === "/api/v1/auth/csrf") return Response.json({ csrfToken: "test" })
  if (path === "/api/v1/admin/site/revisions/1") return response(revisions[0])
  if (path === "/api/v1/admin/site/media") {
    assert.equal(init.method, "POST")
    assert.equal(init.headers.get("X-CSRFToken"), "test")
    assert.equal(init.headers.get("Content-Type"), null)
    assert.equal(init.body.get("file").name, "synthetic.png")
    return response({ url: sample, kind: "image" })
  }
  assert.equal(path, "/api/v1/admin/site")
  assert.equal(init.credentials, "same-origin")
  if (!init.method) return state()
  assert.equal(init.headers.get("X-CSRFToken"), "test")
  const body = JSON.parse(init.body)
  assert.equal(body.version, revisions.length)
  if (conflict) return Response.json({ error: { message: "Conflito de teste" } }, { status: 409 })
  const { action } = body
  const next = action === "publish" ? revisions.at(-1) : action === "restore" ? revisions[body.sourceVersion - 1] : body.content
  revisions.push(next)
  if (action === "publish") publishedVersion = revisions.length
  history.unshift({ version: revisions.length, action, authorId: "admin-teste", createdAt: "2026-01-01T10:00:00Z" })
  return state()
}
window.fetch = globalThis.fetch
const button = name => [...document.querySelectorAll("button")].find(el => el.textContent === name)
async function click(name) {
  const element = button(name)
  assert.ok(element && !element.disabled, "Botão ausente ou indisponível: " + name)
  await act(async () => element.click())
}
async function setValue(input, value) {
  const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(input), "value").set
  await act(async () => {
    setter.call(input, value)
    input.dispatchEvent(new window.Event("input", { bubbles: true }))
  })
}

try {
  const { complete } = await vite.ssrLoadModule("/src/website/edition.ts")
  const hidden = { ...defaultSite.sections[0], kind: "about", visible: false, text: "Reservado" }
  const input = { ...defaultSite, sections: [...defaultSite.sections, hidden] }
  const filled = complete(input)
  assert.equal(filled.sections.length, 8)
  assert.equal(filled.sections.filter(s => s.kind === "about").length, 1)
  assert.deepEqual(filled.sections[1], hidden)
  assert.deepEqual(complete(filled), filled)
  assert.equal(input.sections.length, 2)
  const { default: PublicWebsite } = await vite.ssrLoadModule("/src/website/PublicWebsite.tsx")
  const { default: CmsPage } = await vite.ssrLoadModule("/src/CmsPage.tsx")
  await act(async () => root.render(createElement(CmsPage)))
  assert.equal(button("Publicar").disabled, true)
  await setValue(document.querySelector(".cms-fields input"), "Nome de teste")
  await setValue(document.querySelectorAll('.cms-fields input:not([type])')[1], "SEO sintético")
  await click("Guardar rascunho")
  assert.equal(revisions[0].name, "Nome de teste")
  await click("+ Adicionar secção")
  await setValue(document.querySelector(".cms-fields textarea"), "Texto visível")
  await click("+ Adicionar elemento")
  await setValue(document.querySelector(".cms-item input"), "Elemento de teste")
  const picker = document.querySelector('.cms-item input[type=file]')
  Object.defineProperty(picker, "files", { value: [new File(["mock"], "synthetic.png", { type: "image/png" })] })
  await act(async () => picker.dispatchEvent(new window.Event("change", { bubbles: true })))
  assert.equal(document.querySelector(".cms-media img").getAttribute("src"), mediaPath(sample, true))
  await click("Guardar rascunho")
  assert.equal(revisions.length, 1)
  assert.match(document.querySelector("[role=alert]").textContent, /descrição/)
  await setValue([...document.querySelectorAll(".cms-item input[required]")].at(-1), "Imagem de teste")
  await click("↑ Subir")
  await click("Guardar rascunho")
  assert.equal(revisions.at(-1).sections[0].kind, "about")
  assert.ok(button("+ Adicionar secção").disabled)
  const kindSelect = document.querySelector(".cms-index select")
  await act(async () => {
    kindSelect.value = "team"
    kindSelect.dispatchEvent(new window.Event("change", { bubbles: true }))
  })
  await click("+ Adicionar secção")
  await setValue(document.querySelector(".cms-fields textarea"), "Elemento oculto")
  await act(async () => document.querySelector(".cms-check input").click())
  assert.ok(button("+ Adicionar secção").disabled)
  await click("Identidade e SEO")
  await click("Editar secção existente (oculta)")
  assert.equal(document.querySelector(".cms-fields textarea").value, "Elemento oculto")
  await click("Pré-visualizar")
  assert.match(document.querySelector("dialog").textContent, /Texto visível/)
  assert.doesNotMatch(document.querySelector("dialog").textContent, /Elemento oculto/)
  assert.equal(document.querySelector("dialog .df-item-copy img").getAttribute("src"), mediaPath(sample, true))
  await click("Fechar")
  assert.equal(button("Publicar").disabled, true)
  await click("Guardar rascunho")
  await click("Publicar")
  assert.equal(publishedVersion, 4)
  await click("Ver versão 1")
  assert.doesNotMatch(document.querySelector("dialog").textContent, /Texto visível/)
  await click("Fechar")
  await click("Restaurar versão 1")
  assert.equal(publishedVersion, 4)
  assert.deepEqual(revisions.at(-1), revisions[0])
  conflict = true
  await setValue(document.querySelector(".cms-fields input"), "Rascunho local")
  await click("Guardar rascunho")
  assert.match(document.querySelector("[role=alert]").textContent, /Conflito/)
  assert.equal(document.querySelector(".cms-fields input").value, "Rascunho local")
  await click("Completar capítulos Dental Couture")
  await click("Pré-visualizar")
  assert.equal(document.querySelectorAll("dialog .df-site main>section").length, 8)
  assert.ok(document.querySelector("dialog .dc-study"))
  await click("Fechar")
  assert.equal(publishedVersion, 4)
  publicOnly = true
  unavailable = true
  await act(async () => root.render(createElement(PublicWebsite)))
  assert.match(document.body.textContent, /temporariamente indisponíveis/)
  unavailable = false
  await click("Tentar novamente")
  assert.match(document.body.textContent, /Texto visível/)
  assert.doesNotMatch(document.body.textContent, /Elemento oculto|Rascunho local/)
  assert.equal(document.querySelector(".df-item-copy img").getAttribute("src"), sample)
  assert.equal(document.querySelector(".df-item-copy img").alt, "Imagem de teste")
  assert.equal(document.title, "SEO sintético")
  assert.equal(document.querySelector('meta[property="og:title"]').content, "SEO sintético")
  assert.ok(requests > 10)
  const legal = ["/privacidade", "/cookies", "/termos", "/contactos"]
  const links = Array.from(document.querySelectorAll(".df-footer a"), el => el.getAttribute("href"))
  for (const path of legal) assert.ok(links.includes(path), path)
  assert.ok(!links.includes("/privacidade.html"))
  const { default: Information } = await vite.ssrLoadModule("/src/website/Information.tsx")
  const count = requests
  for (const path of legal) {
    await act(async () => root.render(createElement(Information, { path })))
    assert.equal(document.querySelectorAll("main h1").length, 1)
    assert.equal(document.querySelector('nav [aria-current="page"]').getAttribute("href"), path)
    assert.match(document.body.textContent, /Demonstração académica · Nota informativa/)
    if (path !== "/contactos") {
      assert.match(document.body.textContent, /aguarda(m)? validação/)
      assert.doesNotMatch(document.querySelector("h1").textContent, /Política de/)
    }
    assert.equal(document.querySelector(".df-brand").getAttribute("href"), "/")
    if (path === "/contactos") assert.ok(document.querySelector('main a[href="/clinic"]'))
    if (path === "/cookies") assert.match(document.body.textContent, /csrftoken.*pi4_session/)
  }
  assert.equal(requests, count)
  console.log("Website e CMS passaram com API sintética.")
} finally {
  await act(async () => root.unmount())
  await vite.close()
  dom.window.close()
}
