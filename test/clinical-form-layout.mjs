// Run after npm run build with Playwright Chromium installed.
import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import { chromium } from "playwright"

const index = await readFile("dist/index.html", "utf8")
const styles = [...index.matchAll(/href="\/?(assets\/[^"]+\.css)"/g)]
assert.ok(styles.length, "Missing application CSS")
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
try {
  const page = await browser.newPage()
  await page.route("**/*", route => route.abort())
  await page.setContent(`<div class="app"><main id="app-content"><div class="admin-users-page">
    <dialog open class="admin-drawer-backdrop"><div class="admin-user-drawer">
    <form class="admin-user-form"><fieldset class="admin-permissions">
      <legend>Permissões profissionais</legend>
      <label><input type="checkbox"><span>Criar encomendas</span></label>
      <label><input type="radio"><span>Associar conta existente</span></label>
    </fieldset></form></div></dialog></div></main></div>`)
  for (const [, path] of styles) await page.addStyleTag({ path: "dist/" + path })
  for (const width of [320, 390, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 })
    const bounds = await page.locator("label").evaluateAll(labels => labels.map(label => {
      const field = label.querySelector("input").getBoundingClientRect()
      const text = label.querySelector("span").getBoundingClientRect()
      return field.width >= 16 && field.width <= 24 && field.right <= text.left &&
        text.right <= Math.min(innerWidth, label.getBoundingClientRect().right) + 1
    }))
    assert.deepEqual(bounds, [true, true], "Clipped permission at " + width)
  }
  console.log("Permission labels fit at all six widths")
} finally {
  await browser.close()
}
