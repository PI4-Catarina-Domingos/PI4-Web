import { useEffect, useState } from "react"
import {complete,demoContent} from "./edition"
import SiteView from "./SiteView"
import { contentError, defaultSite, mediaPath, type SiteContent } from "./content"

function applyMetadata(site: SiteContent) {
  const title = site.seoTitle || site.name
  document.title = title
  const image = new URL(mediaPath(site.logo, false) || "/brand/catarina-domingos.png", window.location.origin).href
  for (const [selector, value] of [
    ['name="description"', site.seoDescription],
    ['property="og:description"', site.seoDescription],
    ['property="og:title"', title],
    ['property="og:image"', image],
    ['name="twitter:image"', image],
  ]) {
    document.head.querySelector("meta[" + selector + "]")?.setAttribute("content", value)
  }
}

export default function PublicWebsite() {
  const [site, setSite] = useState<SiteContent>(defaultSite)
  const [unavailable, setUnavailable] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const sample=new URLSearchParams(window.location.search).get("estudo")==="couture"
  useEffect(() => {
    if(sample)return
    const controller = new AbortController()
    async function load() {
      const response = await fetch("/api/v1/public/site", {
        credentials: "omit", cache: "no-store", signal: controller.signal,
      })
      if (!response.ok) throw new Error()
      const { data } = await response.json() as { data: SiteContent | null }
      if (data === null || controller.signal.aborted) return
      if (contentError(data)) throw new Error()
      setSite(data)
      applyMetadata(data)
    }
    setUnavailable(false)
    load().catch(() => { if (!controller.signal.aborted) setUnavailable(true) })
    return () => controller.abort()
  }, [attempt,sample])
  return <>
    {sample&&<div className="df-offline">Demonstração editorial · textos, equipa, serviços, instalações e contactos sujeitos a confirmação.</div>}
    <SiteView site={sample?demoContent(complete(defaultSite)):site} />
    {unavailable && <div className="df-offline" role="status">
      Os conteúdos do laboratório estão temporariamente indisponíveis.
      <button onClick={() => setAttempt(attempt + 1)}>Tentar novamente</button>
    </div>}
  </>
}
