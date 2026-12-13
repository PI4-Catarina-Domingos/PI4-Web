import LaboratoryLogo from "../LaboratoryLogo";
import { useEffect, useRef, useState } from 'react'
import SculpturalTooth from './SculpturalTooth'
import './website.css'

const navigation = [['laboratorio', 'O laboratório'], ['trabalho', 'O nosso trabalho'], ['processo', 'Processo'], ['contactos', 'Contactos']]
const portal = '/clinic'
function PublicHeader() {
  const [open, setOpen] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)
  return <header className="df-header" onKeyDown={event => { if (event.key === 'Escape') { setOpen(false); toggle.current?.focus() } }}>
    <a href="#inicio" className="df-brand" aria-label="Catarina Domingos — início"><LaboratoryLogo decorative /><span>CATARINA DOMINGOS<small>LABORATÓRIO DE PRÓTESE DENTÁRIA</small></span></a>
    <button ref={toggle} className="df-menu" aria-expanded={open} aria-controls="df-navigation" onClick={() => setOpen(!open)}>{open ? 'Fechar −' : 'Menu +'}</button>
    <nav id="df-navigation" aria-label="Navegação principal" className={open ? 'df-open' : ''}>{navigation.map(([id, label]) => <a key={id} href={`#${id}`} onClick={() => setOpen(false)}>{label}</a>)}<a className="df-access" href={portal}>Portal da clínica ↗</a></nav>
  </header>
}
function Label({ children }: { children: React.ReactNode }) { return <p className="df-label">{children}</p> }
export default function PublicWebsite() {
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const previousTitle = document.title
    const previousLanguage = document.documentElement.lang
    document.title = 'Catarina Domingos | Laboratório de Prótese Dentária'
    document.documentElement.lang = 'pt-PT'
    const observer = new IntersectionObserver(entries => entries.forEach(entry => { if (entry.isIntersecting) { entry.target.classList.add('df-visible'); observer.unobserve(entry.target) } }), { threshold: .12 })
    root.current?.querySelectorAll('[data-reveal]').forEach(element => observer.observe(element))
    return () => { observer.disconnect(); document.title = previousTitle; document.documentElement.lang = previousLanguage }
  }, [])
  return <div className="df-site" ref={root}>
    <a className="df-skip" href="#df-main">Saltar para o conteúdo</a>
    <PublicHeader />
    <main id="df-main" tabIndex={-1}>
      <section id="inicio" className="df-hero">
        <div className="df-hero-top"><Label>DENTAL COUTURE — PRECISION IN MOTION</Label><span className="df-edition">FORMA / MATÉRIA / RIGOR</span></div>
        <div className="df-hero-grid"><div className="df-hero-copy"><h1>A PRECISÃO<br/>TEM <em>FORMA.</em></h1><p>Rigor técnico, atenção ao detalhe e uma abordagem dedicada a cada trabalho.</p><a className="df-button" href="#laboratorio">CONHECER O LABORATÓRIO <span>↗</span></a><a className="df-text-link" href="#processo">EXPLORAR O PROCESSO <span>↓</span></a></div><SculpturalTooth /></div>
        <div className="df-hero-bottom"><span>ANATOMIA ENCONTRA INTENÇÃO.</span><span>01 — 07 <span aria-hidden="true">↓</span></span></div>
      </section>
      <section id="laboratorio" className="df-section df-ivory"><Label>02 / O LABORATÓRIO</Label><div className="df-editorial" data-reveal><h2>ONDE O<br/>DETALHE<br/><em>IMPORTA.</em></h2><div className="df-prose"><span className="df-small-rule"/><p className="df-lead">Uma forma é o resultado<br/>de muitas decisões.</p><p>No Laboratório de Prótese Dentária Catarina Domingos, cada trabalho merece rigor técnico e atenção ao detalhe. Uma abordagem dedicada àquilo que torna cada caso singular.</p><a className="df-text-link" href="#trabalho">DESCOBRIR O NOSSO TRABALHO ↗</a></div></div><div className="df-values"><span>01 / RIGOR TÉCNICO</span><span>02 / ATENÇÃO AO DETALHE</span><span>03 / DEDICAÇÃO</span></div></section>
      <section id="trabalho" className="df-section"><Label>03 / O NOSSO TRABALHO</Label><div className="df-section-heading" data-reveal><h2>CADA FORMA.<br/><em>CADA DETALHE.</em></h2><p>Da leitura da anatomia<br/>à expressão da matéria.</p></div><p className="df-note">Áreas ilustrativas — apresentação de serviços sujeita a validação pelo laboratório.</p><div className="df-work-list">{[['Coroas e pontes', 'A anatomia em cada elemento.', '01'], ['Próteses removíveis', 'Forma, relação e detalhe.', '02'], ['Goteiras', 'Um estudo de adaptação e precisão.', '03']].map(([title, text, number]) => <div className="df-work-row" key={title} data-reveal><span className="df-label">{number}</span><h3>{title}</h3><p>{text}</p><span aria-hidden="true">↗</span></div>)}</div></section>
      <section id="processo" className="df-section df-process"><Label>04 / PROCESSO</Label><h2 data-reveal>DA IDEIA<br/><em>À FORMA.</em></h2><p className="df-note">Um percurso ilustrativo. Etapas sujeitas a validação pelo laboratório.</p><ol className="df-timeline">{[['Receção', 'Compreender o pedido.'], ['Planeamento', 'Definir o caminho.'], ['Produção', 'Dar forma à intenção.'], ['Controlo', 'Observar cada detalhe.'], ['Entrega', 'Concluir o percurso.']].map(([title, text], index) => <li key={title} data-reveal><span>0{index+1}</span><h3>{title}</h3><p>{text}</p></li>)}</ol></section>
      <section className="df-section df-ivory df-platform"><Label>05 / PLATAFORMA DIGITAL</Label><div className="df-editorial" data-reveal><h2>LIGAÇÕES<br/>MAIS<br/><em>INTELIGENTES.</em></h2><div className="df-prose"><span className="df-status">EM VALIDAÇÃO</span><p className="df-lead">O próximo capítulo<br/>da nossa ligação.</p><p>O acesso ao Portal da Clínica é reservado a contas autenticadas. A disponibilidade funcional continua em validação.</p><a className="df-button" href={portal}>ACEDER AO PORTAL DA CLÍNICA <span>↗</span></a></div></div></section>
      <section id="contactos" className="df-section df-contact"><Label>06 / CONTACTOS</Label><h2 data-reveal>VAMOS TRABALHAR<br/><em>JUNTOS?</em></h2><div className="df-contact-bottom"><p>Uma conversa é o primeiro passo.<br/><span>Os contactos institucionais serão disponibilizados após confirmação pelo laboratório.</span></p><a className="df-text-link" href="#laboratorio">CONHECER O LABORATÓRIO ↗</a></div></section>
    </main>
    <footer className="df-footer"><div className="df-footer-top"><a href="#inicio" className="df-brand"><LaboratoryLogo decorative /><span>CATARINA DOMINGOS<small>LABORATÓRIO DE PRÓTESE DENTÁRIA</small></span></a><nav aria-label="Navegação de rodapé">{navigation.map(([id, label]) => <a key={id} href={`#${id}`}>{label}</a>)}<a href="/admin">Área reservada ↗</a></nav></div><div className="df-footer-bottom"><span>© {new Date().getFullYear()} CATARINA DOMINGOS</span><span>ONE ECOSYSTEM. TWO EXPERIENCES.</span><a href="#inicio">VOLTAR AO TOPO ↑</a></div></footer>
  </div>
}
