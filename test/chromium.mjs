// Called only by PI4-Django/scripts/test-core-postgres.py --final --chromium.
import assert from "node:assert/strict"
import { chromium } from "playwright"
import { createServer } from "vite"
const api = process.env.PI4_TEST_ORIGIN
assert.match(api, /^http:\/\/127\.0\.0\.1:\d+$/)
process.env.PI4_DJANGO_PORT = new URL(api).port
const server = await createServer({
  server: { host: "127.0.0.1", port: 0, strictPort: false, open: false },
})
let browser
try {
  await server.listen()
  const baseURL = "http://127.0.0.1:" + server.httpServer.address().port
  browser = await chromium.launch({ executablePath: process.env.PI4_CHROMIUM })
  const errors = []
  async function pageFor(width) {
    const page = await browser.newPage({
      baseURL,
      viewport: { width, height: 900 },
      reducedMotion: "reduce",
    })
    page.setDefaultTimeout(15000)
    page.on("pageerror", (error) => errors.push(error.message))
    await page.route("**/*", (route) =>
      new URL(route.request().url()).origin === baseURL
        ? route.continue()
        : route.abort(),
    )
    return page
  }
  async function fits(page) {
    const excess = await page.evaluate(
      () => document.documentElement.scrollWidth - innerWidth,
    )
    assert.ok(
      excess <= 1,
      new URL(page.url()).pathname + " overflows by " + excess,
    )
  }
  async function capture(page, name) {
    if (process.env.PI4_BROWSER_OUT) {
      await page.screenshot({
        path: process.env.PI4_BROWSER_OUT + "/" + name + ".png",
      })
    }
  }
  async function login(path, email, width) {
    const page = await pageFor(width)
    await page.goto(path)
    await page.getByLabel("Email", { exact: true }).fill(email)
    await page.getByLabel("Palavra-passe").fill(process.env.PI4_TEST_PASSWORD)
    await page.locator("form button[type=submit]").click()
    return page
  }
  const visitor = await pageFor(390)
  await visitor.goto("/")
  await visitor.getByRole("link", { name: "Teste — início" }).first().waitFor()
  await fits(visitor)
  await visitor.keyboard.press("Tab")
  assert.match(await visitor.locator(":focus").innerText(), /Saltar/i)
  await visitor.goto("/src/website/brand/index.html")
  await visitor.waitForFunction(
    () =>
      document.images.length === 3 &&
      [...document.images].every((i) => i.naturalWidth),
  )
  await visitor.setViewportSize({ width: 1200, height: 700 })
  await capture(visitor, "brand")
  const admin = await login(
    "/admin?view=website",
    process.env.PI4_TEST_EMAIL,
    1440,
  )
  await admin.getByLabel("Nome institucional").fill("Laboratório sintético")
  await admin
    .getByRole("button", { name: "Pré-visualizar", exact: true })
    .click()
  await admin.getByRole("dialog").waitFor()
  await admin.keyboard.press("Escape")
  await admin.getByRole("button", { name: "Guardar rascunho" }).click()
  await admin.getByText("Rascunho guardado.", { exact: true }).waitFor()
  await fits(admin)
  await capture(admin, "cms")
  await visitor.goto("/")
  await visitor.getByRole("link", { name: "Teste — início" }).first().waitFor()
  admin.once("dialog", (dialog) => dialog.accept())
  await admin.getByRole("button", { name: "Publicar", exact: true }).click()
  await admin.getByText("Website publicado.", { exact: true }).waitFor()
  await visitor.reload()
  await visitor
    .getByRole("link", { name: "Laboratório sintético — início" })
    .first()
    .waitFor()
  await fits(visitor)
  await capture(visitor, "website")
  await admin.reload()
  await admin.getByLabel("Nome institucional").waitFor()
  assert.equal(
    await admin.getByLabel("Nome institucional").inputValue(),
    "Laboratório sintético",
  )
  await admin.goto("/admin?view=orders")
  await admin.getByText("Paciente A", { exact: true }).waitFor()
  await capture(admin, "admin-orders")
  await admin.getByText("Paciente A", { exact: true }).click()
  await admin
    .getByLabel("Tipo de trabalho")
    .selectOption({ label: "Trabalho A" })
  await admin
    .locator(".work-stage-preview")
    .getByText("Etapa interna", { exact: true })
    .waitFor()
  await admin
    .getByRole("button", { name: "Adicionar trabalho", exact: true })
    .click()
  await admin
    .getByRole("status")
    .filter({ hasText: /Trabalho Trabalho A adicionado com sucesso/ })
    .waitFor()
  await admin.reload()
  await admin.getByRole("heading", { name: /Trabalhos do pedido/ }).waitFor()
  assert.equal(await admin.locator(".order-job").count(), 2)
  await fits(admin)
  await capture(admin, "admin-detail")
  for (const width of [320, 390, 768, 1440]) {
    await admin.setViewportSize({ width, height: 900 })
    await fits(admin)
    if (width === 390) await capture(admin, "detail-mobile")
  }
  for (const view of [
    "dashboard",
    "jobs",
    "patients",
    "settings",
    "users",
    "work-types",
    "clients",
    "doctors",
    "employees",
    "reports",
    "audit",
  ]) {
    await admin.goto("/admin?view=" + view)
    await admin.waitForLoadState("networkidle")
    await fits(admin)
    await capture(admin, view)
    if (view === "jobs" || view === "patients") {
      const action = admin
        .getByRole("button", {
          name: view === "jobs" ? /^Ver etapas|^Ver execução/ : /^Nova ficha$/,
        })
        .first()
      await action.click()
      const dialog = admin.getByRole("dialog")
      await dialog.waitFor()
      if (view === "jobs") await dialog.locator("li").first().waitFor()
      else assert.equal(await dialog.locator("[required]").count(), 2)
      await capture(admin, view + "-drawer")
      await admin.keyboard.press("Escape")
      await dialog.waitFor({ state: "hidden" })
    }
    if (view === "settings") {
      await admin.locator(".fdi-preview summary").click()
      const teeth = admin.locator(".fdi-teeth button")
      for (const [kind, quadrants] of [
        ["permanent", [1, 2, 4, 3]],
        ["primary", [5, 6, 8, 7]],
      ]) {
        await admin.locator(".fdi-preview select").selectOption(kind)
        const n = kind === "primary" ? 5 : 8
        const rows = await teeth.evaluateAll((items) =>
          items.map((b) => [
            Number(b.textContent),
            b.querySelector("svg").dataset.kind,
          ]),
        )
        const expected = quadrants.flatMap((q, i) =>
          Array.from({ length: n }, (_, j) => {
            const pos = i % 2 ? j + 1 : n - j
            return [
              10 * q + pos,
              pos < 3
                ? "incisivo"
                : pos === 3
                  ? "canino"
                  : n === 8 && pos <= 5
                    ? "pré-molar"
                    : "molar",
            ]
          }),
        )
        assert.deepEqual(rows, expected)
        await teeth.nth(1).focus()
        await admin.keyboard.press("Space")
        assert.equal(await teeth.nth(1).getAttribute("aria-pressed"), "true")
        await admin.locator(".fdi-grid").scrollIntoViewIfNeeded()
        await capture(admin, "fdi-" + kind)
      }
    }
    for (const width of [320, 390, 768, 1440]) {
      await admin.setViewportSize({ width, height: 900 })
      await fits(admin)
      if (width === 390 && ["patients", "settings", "jobs"].includes(view))
        await capture(admin, view + "-mobile")
    }
  }
  await admin
    .getByRole("button", { name: "A minha conta", exact: true })
    .click()
  await admin.getByRole("heading", { name: "A minha conta" }).waitFor()
  await capture(admin, "account")
  const change = admin.locator(".os-password").first()
  await change.locator("[name=currentPassword]").fill("invalid")
  await change.locator("[name=newPassword]").fill("Next!Synthetic123")
  await change.locator("[name=repeat]").fill("Next!Synthetic123")
  await change.locator("button[type=submit]").click()
  await change.getByRole("alert").filter({ hasText: "atual" }).waitFor()
  // Only the disposable PostgreSQL fixture may rotate credentials in this test.
  assert.match(process.env.PI4_TEST_EMAIL, /@example\.test$/)
  const synthetic = "Next!Synthetic123"
  for (const [oldPassword, newPassword] of [
    [process.env.PI4_TEST_PASSWORD, synthetic],
    [synthetic, process.env.PI4_TEST_PASSWORD],
  ]) {
    await change.locator("[name=currentPassword]").fill(oldPassword)
    await change.locator("[name=newPassword]").fill(newPassword)
    await change.locator("[name=repeat]").fill(newPassword)
    await change.locator("button[type=submit]").click()
    await admin
      .getByRole("heading", { name: "Palavra-passe alterada" })
      .waitFor()
    await admin.getByText("Voltar ao acesso").click()
    await admin
      .getByLabel("Email", { exact: true })
      .fill(process.env.PI4_TEST_EMAIL)
    await admin.getByLabel("Palavra-passe", { exact: true }).fill(newPassword)
    await admin.locator("form button[type=submit]").click()
    await admin
      .getByRole("button", { name: "A minha conta", exact: true })
      .click()
    await admin.getByRole("heading", { name: "A minha conta" }).waitFor()
  }
  const forgot = await pageFor(390)
  await forgot.goto("/admin")
  await forgot.getByText("Esqueci-me da palavra-passe").click()
  await forgot.getByLabel("Email").fill("demo@example.test")
  await capture(forgot, "recovery")
  await forgot.locator("button[type=submit]").click()
  await forgot.getByRole("alert").waitFor()
  await forgot.goto("/admin#recover=synthetic")
  await forgot.reload()
  await forgot.locator("input[name=newPassword]").waitFor()
  assert.equal(new URL(forgot.url()).hash, "")
  const clinic = await login("/clinic", process.env.PI4_TEST_CLINIC, 390)
  await clinic.getByText("Paciente A", { exact: true }).first().waitFor()
  assert.doesNotMatch(
    await clinic.locator("body").innerText(),
    /Paciente B|Etapa interna|Nota da Web|teste\.pdf/,
  )
  await fits(clinic)
  await capture(clinic, "clinic")
  await clinic.setViewportSize({ width: 1440, height: 900 })
  await clinic
    .getByRole("button", { name: /Consultar encomenda .*Paciente A/ })
    .first()
    .click()
  await clinic.locator(".clinic-timeline").waitFor()
  await fits(clinic)
  assert.doesNotMatch(
    await clinic.locator(".clinic-order-detail").innerText(),
    /Paciente B|Etapa interna|Nota da Web/,
  )
  await capture(clinic, "clinic-detail")
  assert.deepEqual(errors, [])
  console.log(
    "Chromium",
    browser.version(),
    "CMS, public, keyboard, 390/1440, clinic isolation passed",
  )
} finally {
  await browser?.close()
  await server.close()
}
