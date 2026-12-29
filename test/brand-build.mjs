// Run after npm run build. Exercise the built assets without a network API.
import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import { chromium } from "playwright"
import { preview } from "vite"

const output = process.env.PI4_BROWSER_OUT
const api = "/api/v1/public/site"
const site = { name: "Catarina Domingos", seoTitle: "Teste", seoDescription: "Teste",
  logo: "/api/v1/public/media/34567890-5678-4890-8234-567890123456",
  sections: [{ kind: "home", title: "A precisão tem forma.", text: "Laboratório de Prótese Dentária Catarina Domingos", visible: true, items: [] }] }
const server = await preview({ preview: { host: "127.0.0.1", port: 0, proxy: {}, open: false } })
const baseURL = "http://127.0.0.1:" + server.httpServer.address().port
let browser
try {
  browser = await chromium.launch({ executablePath: process.env.PI4_CHROMIUM })
  for (const width of [1440, 390, 320, 851]) {
    const page = await browser.newPage({ baseURL, viewport: { width, height: width > 850 ? 900 : 844 }, reducedMotion: "reduce" })
    page.setDefaultTimeout(7000)
    const errors = []
    page.on("pageerror", e => errors.push(e.message))
    let mode = "offline"
    await page.route("**/*", route => {
      const url = new URL(route.request().url())
      if (url.origin !== baseURL) return route.abort()
      if (url.pathname === api && mode !== "offline") return route.fulfill({ json: { data: site } })
      if (url.pathname.startsWith("/api/")) return route.fulfill({ status: 503, json: { error: { code: "UNAVAILABLE" } } })
      return route.continue()
    })
    await page.goto("/")
    await page.locator(".df-offline").waitFor()
    const brand = page.locator(".df-brand img")
    await brand.first().waitFor({ state: "attached" })
    await page.evaluate(() => document.fonts.ready)
    const inspect = () => brand.evaluateAll(images => images.map(i => [i.naturalWidth, getComputedStyle(i).backgroundColor, i.getAttribute("src")]))
    const images = await inspect()
    console.log(width, images[0], "overflow", await page.evaluate(() => document.documentElement.scrollWidth - innerWidth))
    if (output && [1440, 390].includes(width)) {
      await page.screenshot({path: output + "/" + "depois" + width + ".png"})
    }
    assert.equal(images.length, 2)
    for (const [size, bg, src] of images) {
      assert.ok(size > 0)
      assert.equal(bg, "rgba(0, 0, 0, 0)")
      assert.match(src, /dourado-branco-.*\.svg$/)
      assert.ok((await readFile("dist" + src, "utf8")).includes("<svg"))
    }
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
    await page.keyboard.press("Tab")
    assert.match(await page.locator(":focus").innerText(), /Saltar/i)
    if (width < 851) {
      const menu = page.locator(".df-menu")
      await menu.click()
      await page.locator(".df-open").waitFor()
      await page.keyboard.press("Escape")
      assert.equal(await menu.getAttribute("aria-expanded"), "false")
      assert.ok(await menu.evaluate(b => b === document.activeElement))
    }
    mode = "broken"
    const failed = page.waitForResponse(r => r.url().endsWith(site.logo))
    await page.locator(".df-offline button").click()
    await failed
    await page.waitForFunction(() => [...document.querySelectorAll(".df-brand img")].every(i => i.naturalWidth && i.src.endsWith(".svg")))
    assert.deepEqual(errors, [])
    await page.close()
  }
} finally {
  await browser?.close()
  await server.close()
}
