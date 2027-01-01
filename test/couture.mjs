import { chromium } from "playwright"

import { preview } from "vite"

import assert from "node:assert/strict"

import { mkdir } from "node:fs/promises"

const dest = process.env.PI4_OUT

if (dest) await mkdir(dest, { recursive: true })

const server = await preview({ preview: { host: "127.0.0.1", port: 5401 } })

const browser = await chromium.launch({
  executablePath: process.env.PI4_CHROMIUM,
  args: ["--enable-unsafe-swiftshader"],
})

try {
  for (const width of [1440, 390, 768, 320]) {
    const p = await browser.newPage({
      viewport: { width, height: width === 1440 ? 930 : 850 },
      reducedMotion: width === 320 ? "reduce" : "no-preference",
    })

    const errors = []

    p.on("pageerror", (e) => errors.push(e.message))

    await p.route("**/api/**", (route) =>
      route.fulfill({ json: { data: null } }),
    )

    if (width === 320)
      await p.addInitScript(() => {
        window.WebGL2RenderingContext = undefined
      })

    await p.goto(server.resolvedUrls.local[0] + "?estudo=couture")

    await p.locator(".df-hero h1").waitFor()

    const stage = p.locator(".dc-stage").first()

    if (width !== 320) await stage.locator("canvas").evaluate(async (el) => {
        for (let i = 0; i < 80 && el.style.opacity !== "1"; i++)
          await new Promise((r) => setTimeout(r, 150))
      })

    await p.waitForTimeout(1400)

    const shot = async (label) => {
      if (dest) await p.screenshot({ path: dest + "/" + label + ".png" })
    }

    await shot("Capa-" + width)

    assert.equal(await p.locator(".df-site main>section").count(), 8)

    const overflow = await p.evaluate(
      () => document.documentElement.scrollWidth - innerWidth,
    )

    console.log(
      width,
      overflow,
      await stage.locator("canvas").evaluate((el) => el.style.opacity),
      errors,
    )

    assert.equal(overflow, 0)

    assert.deepEqual(errors, [])

    await p.keyboard.press("Tab")

    assert.equal(await p.locator(":focus").getAttribute("class"), "df-skip")

    if (width < 850) {
      await p.locator(".df-menu").click()

      await p.keyboard.press("Escape")

      assert.equal(
        await p.locator(".df-menu").getAttribute("aria-expanded"),
        "false",
      )
    }

    if (width === 320) {
      assert.ok(await stage.locator("img").evaluate((i) => i.naturalWidth > 0))

      assert.equal(
        await p
          .locator("h1")
          .evaluate((h) => getComputedStyle(h).animationName),
        "none",
      )
    } else {
      await stage
        .locator('canvas[style*="opacity: 1"]')
        .waitFor({ timeout: 3000 })

      const lab = p.locator(".dc-study")

      await lab.scrollIntoViewIfNeeded()

      await lab.getByText("Cromo", { exact: true }).click()

      await lab.getByLabel("Separação").press("End")

      await lab.getByLabel("Rotação").press("ArrowRight")

      await p.waitForTimeout(550)

      assert.ok((await lab.locator("canvas").boundingBox()).width > 230)

      await lab.locator("canvas").scrollIntoViewIfNeeded()

      await shot("Estudo-" + width)

      await lab.getByText("Malha", { exact: true }).click()

      await p.waitForTimeout(600)

      if (width === 1440) await shot("Malha")

      assert.equal(
        await lab
          .getByText("Malha", { exact: true })
          .getAttribute("aria-pressed"),
        "true",
      )

      await lab.getByText("Repor vista").click()

      assert.deepEqual(errors, [])
    }

    await p.close()
  }
} finally {
  await browser.close()
  await server.close()
}
