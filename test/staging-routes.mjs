// Local contract only. Vercel must still be checked after deployment.
import { readFile, readdir } from "node:fs/promises"
import assert from "node:assert/strict"

const { routes } = JSON.parse(await readFile("vercel.json", "utf8"))
const files = await readdir("dist", { recursive: true })
const matches = (rule, path) => new RegExp("^" + rule.src + "$").test(path)
for (const path of ["/api", "/api/health", "/api/v1/auth/session", "/api/v1/orders?limit=1"]) {
  const pathname = new URL(path, "https://local.invalid").pathname
  const route = new RegExp("^" + routes[0].src + "$")
  assert.equal(pathname.replace(route, routes[0].dest), "https://catarinadomingoslab-api.onrender.com" + pathname)
}
assert.equal(routes[0].status, undefined)
assert.equal(routes[0].headers["Cache-Control"], "private, no-store")
assert.ok(!files.includes("api-unavailable.json"))
assert.equal(routes[1].handle, "filesystem")
for (const path of ["/admin", "/clinic/", "/website", "/admin/"]) {
  assert.ok(matches(routes[2], path))
  assert.equal(routes[2].dest, "/index.html")
}
for (const rule of routes.filter(r => r.status === 308)) {
  assert.ok(matches(routes[2], rule.headers.Location))
  assert.ok(!matches(rule, rule.headers.Location))
}
const redirects = {
  "/privacidade": ["/privacidade.html", "/politica-de-privacidade", "/privacy"],
  "/cookies": ["/cookies.html", "/politica-de-cookies"],
  "/termos": ["/termos.html", "/termos-de-utilizacao", "/terms"],
  "/contactos": ["/contactos.html", "/contact"],
  "/clinic": ["/portal", "/clinica"],
  "/admin": ["/backoffice"],
}
for (const [target, aliases] of Object.entries(redirects)) {
  for (const path of aliases) {
    const match = routes.find(rule => rule.src && matches(rule, path))
    assert.equal(match.status, 308, path)
    assert.equal(match.headers.Location, target, path)
  }
}
for (const path of ["/apix", "/admin/unknown", "/missing"]) {
  assert.ok(!matches(routes[0], path) && !matches(routes[2], path))
  assert.ok(matches(routes.at(-1), path))
  assert.equal(routes.at(-1).status, 404)
}
assert.match(await readFile("dist/index.html", "utf8"), /noindex, nofollow/)
assert.match(await readFile("dist/robots.txt", "utf8"), /Disallow: \/\s*$/)
assert.ok(!files.includes("sitemap.xml"))
for (const name of files.filter(f => /\.(js|html|css|json|svg)$/.test(f))) {
  assert.doesNotMatch(await readFile("dist/" + name, "utf8"), /https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0|10\.0\.2\.2|\[::1\])/i, name)
}
for (const icon of ["catarina-domingos.png", "catarina-domingos-icon.png"]) {
  const file = await readFile("dist/brand/" + icon)
  assert.equal(file.subarray(0, 8).toString("hex"), "89504e470d0a1a0a")
}
console.log("Staging routes, same-origin API proxy, indexing, asset signatures and local URL scan passed")
