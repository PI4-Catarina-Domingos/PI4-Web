// Synthetic interaction checks. No external API or storage.
import assert from "node:assert/strict"
import { JSDOM } from "jsdom"
import react from "@vitejs/plugin-react"
import { createServer } from "vite"

const dom = new JSDOM('<button id="open">Abrir</button><main></main>', {
  url: "https://local.invalid/admin", pretendToBeVisual: true,
})
const { window } = dom
Object.assign(globalThis, {
  window, document: window.document, HTMLElement: window.HTMLElement,
  IS_REACT_ACT_ENVIRONMENT: true,
})
window.HTMLDialogElement.prototype.showModal = function () { this.open = true }
window.HTMLDialogElement.prototype.close = function () { this.open = false }
const { act, createElement: h } = await import("react")
const { createRoot } = await import("react-dom/client")
const vite = await createServer({
  configFile: false, plugins: [react()], appType: "custom",
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
})
const root = createRoot(document.querySelector("main"))
try {
  const { AdminDialog, FileUpload } = await vite.ssrLoadModule("/src/Clinical.tsx")
  const trigger = document.querySelector("#open")
  trigger.focus()
  let closed = 0
  const show = busy => act(async () => root.render(h(AdminDialog, {
    title: "Teste", busy, close: () => closed++,
  }, h("input"))))
  await show(true)
  const dialog = document.querySelector("dialog[open]")
  assert.equal(dialog.getAttribute("aria-label"), "Teste")
  dialog.querySelector("input").focus()
  const cancel = () => dialog.dispatchEvent(new window.Event("cancel", { cancelable: true }))
  cancel()
  assert.equal(closed, 0)
  await show(false)
  cancel()
  assert.equal(closed, 1)
  await act(async () => root.render(null))
  assert.equal(document.activeElement, trigger)

  const sent = [], errors = []
  await act(async () => root.render(h(FileUpload, {
    busy: false, send: f => sent.push(f.name), fail: text => errors.push(text),
  })))
  const drop = async files => {
    const event = new window.Event("drop", { bubbles: true, cancelable: true })
    Object.defineProperty(event, "dataTransfer", { value: { files } })
    await act(async () => document.querySelector(".os-drop").dispatchEvent(event))
    assert.ok(event.defaultPrevented)
  }
  const model = new window.File(["solid test\nendsolid test"], "demo.stl")
  await drop([model])
  await drop([model, model])
  await drop([new window.File([], "empty.png")])
  await drop([new window.File(["x"], "unsupported.txt")])
  assert.deepEqual(sent, ["demo.stl"])
  assert.equal(errors.length, 3)
  console.log("Dialog cancellation, focus return and file drop validation passed")
} finally {
  await act(async () => root.unmount())
  await vite.close()
  dom.window.close()
}
