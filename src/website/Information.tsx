import { useEffect } from "react"
import LaboratoryLogo from "../LaboratoryLogo"
import { defaultSite } from "./content"
import "./website.css"
import "./couture.css"
import "./information.css"

const pages = [
  {
    path: "/privacidade", label: "Privacidade", title: "Política de", accent: "Privacidade",
    sections: [
      ["Navegação pública", "Pode consultar os capítulos e explorar os modelos 3D sem iniciar sessão. Para entregar as páginas, os serviços de alojamento recebem dados técnicos do pedido, como o endereço IP e a página solicitada."],
      ["Áreas reservadas", "O sistema utiliza a conta e o perfil de acesso para identificar o utilizador e limitar os registos que pode consultar. Regista acessos e operações administrativas para fins de segurança e auditoria. Utilize apenas dados fictícios nesta demonstração."],
      ["Informação em revisão", "A identificação do responsável, o canal para exercer direitos, os fundamentos, os destinatários e os prazos de conservação aguardam confirmação. Não envie informação pessoal ou clínica por esta via."],
    ],
  },
  {
    path: "/cookies", label: "Cookies", title: "Política de", accent: "Cookies",
    sections: [
      ["Website público", "Na versão de demonstração verificada, a consulta dos capítulos e dos estudos 3D não instalou cookies de análise ou publicidade."],
      ["Acesso reservado", "O cookie csrftoken ajuda a verificar os pedidos enviados ao servidor. Depois de iniciar sessão, pi4_session permite reconhecer a sessão autenticada. O servidor verifica a sua validade em cada acesso protegido."],
      ["Controlos do navegador", "Pode remover ou bloquear cookies nas definições do navegador. Se bloquear os cookies técnicos, poderá não conseguir iniciar sessão ou guardar alterações. Para terminar o acesso, use a opção de sair na área reservada."],
    ],
  },
  {
    path: "/termos", label: "Termos de utilização", title: "Termos de", accent: "Utilização",
    sections: [
      ["Demonstração académica", "O projeto PI4 apresenta a ligação entre a clínica e o laboratório. Os modelos interativos são estudos visuais. Não servem para diagnóstico, planeamento de tratamentos ou fabrico de próteses."],
      ["Utilização das áreas reservadas", "Utilize apenas a conta que lhe foi atribuída e dados sintéticos. Não carregue fichas, imagens, documentos de pacientes ou encomendas reais. Termine a sessão depois de utilizar o sistema."],
      ["Conteúdo em revisão", "A apresentação de um modelo ou de um fluxo de trabalho não constitui uma proposta comercial. As condições definitivas de utilização aguardam validação do laboratório."],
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
      <p className="df-label">PI4 / Demonstração académica · Em revisão</p>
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
