import { useEffect } from "react"
import LaboratoryLogo from "../LaboratoryLogo"
import { defaultSite } from "./content"
import "./website.css"
import "./couture.css"
import "./information.css"

// Technical notes for the academic demo. Legal drafts stay outside the build.
const pages = [
  {
    path: "/privacidade", label: "Privacidade", title: "Sobre a", accent: "Privacidade",
    sections: [
      ["Acesso público", "Pode consultar os capítulos e explorar os estudos 3D sem iniciar sessão."],
      ["Áreas reservadas", "Utilize apenas dados fictícios na demonstração. Não introduza informações pessoais nem carregue documentos de pacientes."],
      ["Informação legal", "A política de privacidade aguarda validação do laboratório."],
    ],
  },
  {
    path: "/cookies", label: "Cookies", title: "Cookies", accent: "técnicos",
    sections: [
      ["Acesso reservado", "O cookie csrftoken ajuda a verificar os pedidos enviados ao servidor. O cookie pi4_session identifica a sessão autenticada."],
      ["Fim da sessão", "Utilize a opção de terminar sessão antes de sair de um dispositivo partilhado."],
      ["Informação legal", "A política de cookies aguarda validação do laboratório."],
    ],
  },
  {
    path: "/termos", label: "Termos de utilização", title: "Sobre a", accent: "Utilização",
    sections: [
      ["Demonstração académica", "Os modelos interativos são estudos visuais. Utilize apenas a conta de demonstração que lhe foi atribuída e dados fictícios."],
      ["Informação legal", "Os termos de utilização aguardam validação do laboratório."],
    ],
  },
  {
    path: "/contactos", label: "Contactos", title: "Get in", accent: "Touch",
    sections: [
      ["Laboratório de Prótese Dentária Catarina Domingos", "Os contactos diretos e o horário de atendimento aguardam confirmação pelo laboratório."],
      ["Clínicas com acesso", "Na demonstração académica, utilize o portal para acompanhar os pedidos da sua clínica com dados fictícios."],
    ],
  },
]

export default function Information({ path }: { path: string }) {
  const page = pages.find(entry => entry.path === path)!
  useEffect(() => { document.title = page.label + " | " + defaultSite.name }, [page])
  return <div className="df-site df-info">
    <header className="df-header">
      <a className="df-brand" href="/" aria-label={defaultSite.name + " — início"}>
        <LaboratoryLogo dark decorative />
        <span>{defaultSite.name}<small>Laboratório de Prótese Dentária</small></span>
      </a>
      <a className="df-text-link" href="/">← Início</a>
    </header>
    <main>
      <p className="df-label">PI4 / Demonstração académica · Nota informativa</p>
      <h1>{page.title} <em>{page.accent}</em></h1>
      {page.sections.map(([title, copy]) => <section key={title}>
        <h2>{title}</h2><p>{copy}</p>
      </section>)}
      {path === "/contactos" && <a className="df-text-link" href="/clinic">Portal da clínica ↗</a>}
      <nav aria-label="Informações">{pages.map(entry =>
        <a key={entry.path} href={entry.path} aria-current={page === entry ? "page" : undefined}>{entry.label}</a>
      )}</nav>
    </main>
  </div>
}
