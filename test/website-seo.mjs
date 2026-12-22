// Synthetic origins only. Builds stay in memory and never contact a server.
import { build } from "vite"
import assert from "node:assert/strict"
import { JSDOM } from "jsdom"

async function inspect(environment, enabled) {
  process.env.VERCEL_ENV = environment
  process.env.PI4_PUBLIC_INDEX = String(enabled)
  process.env.PI4_SITE_ORIGIN = "https://site.example.test"
  const result = await build({ logLevel: "error", build: { write: false } })
  const { output } = Array.isArray(result) ? result[0] : result
  const files = Object.fromEntries(output.filter(entry => entry.type === "asset").map(entry => [entry.fileName, entry.source]))
  const doc = new JSDOM(files["index.html"]).window.document
  assert.equal(doc.documentElement.lang, "pt-PT")
  assert.equal(doc.querySelector('link[rel="icon"]').getAttribute("href"), "/brand/catarina-domingos-icon.png")
  assert.equal(doc.querySelector('meta[property="og:type"]').content, "website")
  if (environment === "production" && enabled) {
    assert.equal(doc.querySelector('link[rel="canonical"]').href, "https://site.example.test/")
    assert.equal(doc.querySelector('meta[property="og:image"]').content, "https://site.example.test/brand/catarina-domingos.png")
    assert.equal(doc.querySelector('meta[name=robots]'), null)
    assert.match(files["robots.txt"], /Disallow: \/admin\nDisallow: \/clinic\nDisallow: \/api\//)
    assert.match(files["robots.txt"], /Sitemap: https:\/\/site.example.test\/sitemap.xml/)
    assert.match(files["sitemap.xml"], /<loc>https:\/\/site.example.test\/<\/loc>/)
    assert.doesNotMatch(files["sitemap.xml"], /admin|clinic|api|website/)
  } else {
    assert.equal(doc.querySelector('meta[name=robots]').content, "noindex, nofollow")
    assert.equal(files["sitemap.xml"], undefined)
    assert.equal(files["robots.txt"], "User-agent: *\nDisallow: /\n")
    assert.equal(doc.querySelector('link[rel="canonical"]'), null)
  }
}
await inspect("production", false)
await inspect("preview", true)
await inspect("production", true)
console.log("Indexação e Open Graph passaram em três builds locais.")
