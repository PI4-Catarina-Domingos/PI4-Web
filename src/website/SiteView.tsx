import { useEffect, useRef, useState } from "react"
import LaboratoryLogo from "../LaboratoryLogo"
import Piece from "./Piece"
import {editorial} from "./edition"
import { mediaPath, safeLink, sectionKinds, type SiteContent, type SiteItem, type SiteSection } from "./content"
import "./website.css"
import "./couture.css"

function chapter(number: number) {
  return String(number).padStart(2, "0")
}

function Brand({name}:{name:string}) {
  return <a href="#df-top" className="df-brand" aria-label={name + " — início"}>
    <LaboratoryLogo dark decorative />
    <span>{name}<small>Laboratório de Prótese Dentária</small></span>
  </a>
}

type Chapter = { id: string; section: SiteSection; label: string }

function PublicHeader({ chapters, brand }: { chapters: Chapter[]; brand: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)
  return <header className="df-header" onKeyDown={event => {
    if (open && event.key === "Escape") { setOpen(false); toggle.current?.focus() }
  }} onBlur={event => {
    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
  }}>
    {brand}
    <button ref={toggle} type="button" className="df-menu" aria-expanded={open}
      aria-controls="df-navigation" onClick={() => setOpen(!open)}>{open ? "Fechar −" : "Menu +"}</button>
    <nav id="df-navigation" aria-label="Navegação principal" className={open ? "df-open" : ""}>
      {chapters.map(({ id, label }) => <a key={id} href={"#" + id} onClick={() => setOpen(false)}>{label}</a>)}
      {!chapters.some(entry => entry.id === "contactos") && <a href="/contactos">Contactos</a>}
      <a className="df-access" href="/clinic">Portal da clínica ↗</a>
    </nav>
  </header>
}

// Highlight the last word as an editorial accent, with all text rendered by React.
function DisplayTitle({ title }: { title: string }) {
  const words = title.trim().split(/\s+/)
  const last = words.pop()
  return <>{words.join(" ")} <em>{last}</em></>
}

function Artwork({ item, preview }: { item: SiteItem; preview: boolean }) {
  const src = mediaPath(item.media, preview)
  if (!src) return null
  switch (item.mediaKind) {
    case "video": return <figure>
      <video controls playsInline preload="none" aria-label={item.alt} src={src} />
      <figcaption>{item.alt}</figcaption>
    </figure>
    case "model": return <a className="df-text-link" href={src} download="modelo.glb">
      {item.alt} · Transferir modelo 3D (GLB) ↓
    </a>
    case "image": return <img loading="lazy" decoding="async" src={src} alt={item.alt} />
  }
}

function Collection({ section, preview }: { section: SiteSection; preview: boolean }) {
  if (!section.items.length) return null
  const sequence = section.kind === "process"
  const listClass = sequence ? "df-timeline" : section.kind === "portfolio" || section.kind === "team"
    ? "df-gallery" : "df-work-list"
  return <ol className={listClass}>
    {section.items.map((item, index) => {
      const href = safeLink(item.link)
      return <li className={listClass === "df-work-list" ? "df-work-row" : ""} key={index} data-reveal>
        <span className="df-label">{chapter(index + 1)}</span>
        <h3>{href ? <a href={href} rel="noreferrer">{item.title} ↗</a> : item.title}</h3>
        <div className="df-item-copy">
          {item.text && <p>{item.text}</p>}
          <Artwork item={item} preview={preview} />
        </div>
      </li>
    })}
  </ol>
}

function Hero({ section, id, preview, next }: {
  section: SiteSection; id: string; preview: boolean; next?: Chapter
}) {
  return <section id={id} className="df-hero">
    <div className="df-hero-top">
      <p className="df-label">01  /  THE BITE · Início</p>
      <span className="df-edition">DENTAL COUTURE — THE ART OF THE BITE</span>
    </div>
    <div className="df-hero-grid">
      <div className="df-hero-copy">
        <h1><DisplayTitle title={section.title} /></h1>
        {section.text && <p>{section.text}</p>}
        {section.items[0]?.link && safeLink(section.items[0].link)
          ? <a className="df-button" href={safeLink(section.items[0].link)}>{section.items[0].title} ↗</a>
          : next
          ? <a className="df-button" href={"#" + next.id}>{next.label} <span>↓</span></a>
          : <a className="df-button" href="/clinic">Aceder ao portal da clínica <span>↗</span></a>}
      </div>
      <Piece />
    </div>
    <div className="df-hero-bottom"><span>PRECISION HAS A SHAPE.</span><span aria-hidden="true">01 / CD</span></div>
    <Collection section={section.items[0]?.link&&!section.items[0].media&&!section.items[0].text?{...section,items:section.items.slice(1)}:section} preview={preview} />
  </section>
}

function Editorial({ chapter: { id, label, section }, index, preview }: {
  chapter: Chapter; index: number; preview: boolean
}) {
  const light = ["about", "materials", "team", "location"].includes(section.kind)
  return <section id={id} className={"df-section " + (light ? "df-ivory" : "df-process")}>
    <p className="df-label">{chapter(index + 1)} / {editorial[section.kind]} · {label}</p>
    <div className="df-editorial" data-reveal>
      {index === 0 ? <h1><DisplayTitle title={section.title} /></h1> : <h2><DisplayTitle title={section.title} /></h2>}
      {section.text && <div className="df-prose"><span className="df-small-rule" /><p>{section.text}</p></div>}
    </div>
    {section.kind==="portfolio"&&<Piece study />}
    <Collection section={section} preview={preview} />
    {section.kind==="contacts"&&<a className="df-text-link" href="/clinic">Portal da clínica ↗</a>}
  </section>
}

export default function SiteView({ site, preview = false }: { site: SiteContent; preview?: boolean }) {
  const root = useRef<HTMLDivElement>(null)
  const counts = new Map<string, number>()
  const chapters = site.sections.filter(section => section.visible).map(section => {
    const [label, anchor] = sectionKinds[section.kind]
    const count = (counts.get(anchor) || 0) + 1
    counts.set(anchor, count)
    return { section, label: count === 1 ? label : label + " " + count, id: count === 1 ? anchor : anchor + "-" + count }
  })
  const navigation = chapters.filter(chapter => chapter.id !== "inicio")
  const brand = <Brand name={site.name} />

  useEffect(() => {
    if (!preview && window.location.hash) {
      const target = document.getElementById(window.location.hash.slice(1))
      if (target && root.current?.contains(target)) target.scrollIntoView()
    }
    if (!("IntersectionObserver" in window)) return
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("df-visible")
        observer.unobserve(entry.target)
      }
    }), { threshold: 0.1 })
    root.current?.querySelectorAll("[data-reveal]").forEach(element => observer.observe(element))
    return () => observer.disconnect()
  }, [site, preview])

  return <div id="df-top" className="df-site" ref={root} onClick={event => {
    if(event.target instanceof Element && event.target.closest('a[href^="#"]') && !preview && !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches){
      root.current?.querySelectorAll(".dc-bite").forEach(piece=>piece.animate?.([{transform:"scaleY(0)"},{transform:"scaleY(1)",offset:.45},{transform:"scaleY(0)"}],{duration:420,easing:"ease-in-out"}))
    }
    // Previews stay in the dialog and never change the address of the Backoffice.
    if (!preview || !(event.target instanceof Element)) return
    const link = event.target.closest("a")
    if (!link) return
    event.preventDefault()
    if (link.hash) document.getElementById(link.hash.slice(1))?.scrollIntoView()
  }}>
    <i className="dc-bite" aria-hidden="true"/><i className="dc-bite" aria-hidden="true"/>
    <a className="df-skip" href="#df-main">Saltar para o conteúdo</a>
    <PublicHeader chapters={navigation} brand={brand} />
    <main id="df-main" tabIndex={-1}>
      {chapters.length === 0 && <section className="df-section"><h1>{site.name}</h1></section>}
      {chapters.map((chapter, index) => index === 0 && chapter.section.kind === "home"
        ? <Hero key={chapter.id} {...chapter} next={chapters.find(c=>c.section.kind==="contacts")??chapters[1]} preview={preview} />
        : <Editorial key={chapter.id} chapter={chapter} index={index} preview={preview} />)}
    </main>
    <footer className="df-footer">
      <div className="df-footer-top">
        {brand}
        <nav aria-label="Navegação de rodapé">
          {navigation.map(({ id, label }) => <a key={id} href={"#" + id}>{label}</a>)}
          {!navigation.some(entry => entry.id === "contactos") && <a href="/contactos">Contactos</a>}
          <a href="/privacidade">Privacidade</a>
          <a href="/cookies">Cookies</a>
          <a href="/termos">Termos de utilização</a>
          <a href="/admin">Área reservada ↗</a>
        </nav>
      </div>
      <div className="df-footer-bottom">
        <span>© {new Date().getFullYear()} {site.name}</span>
        <a href="#df-top">VOLTAR AO TOPO ↑</a>
      </div>
    </footer>
  </div>
}
