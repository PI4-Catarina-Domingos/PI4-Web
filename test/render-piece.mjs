import { createServer } from "vite"

import { chromium } from "playwright"

import { writeFile } from "node:fs/promises"

const server = await createServer({ server: { host: "127.0.0.1", port: 5426 } })

await server.listen()

const browser = await chromium.launch({
  executablePath: process.env.PI4_CHROMIUM,
  args: ["--enable-unsafe-swiftshader"],
})

try {
  const p = await browser.newPage()

  await p.route("**/api/**", (route) => route.fulfill({ json: { data: null } }))

  await p.goto(server.resolvedUrls.local[0])

  for (const study of [false, true]) {
    const url = await p.evaluate(async (study) => {
      const { mount } = await import("/src/website/studio.ts")

      const c = document.createElement("canvas")

      c.style.width = "1100px"

      document.body.append(c)

      const m = mount(c, study)

      m.draw(0, study ? 1 : 0, 0.58, 0)

      const result = c.toDataURL("image/webp", 0.94)

      m.dispose()

      return result
    }, study)

    await writeFile(
      "public/" + (study ? "study" : "bite") + ".webp",
      Buffer.from(url.split(",")[1], "base64"),
    )
  }
} finally {
  await browser.close()
  await server.close()
}
