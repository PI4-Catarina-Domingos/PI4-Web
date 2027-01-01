import {
  newSection,
  type SiteSection,
  type SiteItem,
  type SectionKind,
  type SiteContent,
} from "./content"

export const editorial: Partial<Record<SectionKind, string>> = {
  home: "The Bite",
  about: "The Lab",
  services: "The Craft",
  process: "The Process",
  materials: "The System",
  portfolio: "The Experience",
  team: "The People",
  contacts: "Let’s Talk",
}

function item(title: string, text: string): SiteItem {
  return { title, text, link: "", alt: "", media: "", mediaKind: "image" }
}
function section(
  kind: SectionKind,
  title: string,
  text: string,
  items: SiteItem[] = [],
): SiteSection {
  return { ...newSection(kind), title, text, items }
}

// Editorial starting points. Only the editor imports these into a real revision.
export function complete(site: SiteContent): SiteContent {
  const template = [
    section("home", "A precisão tem forma.", site.name),
    section(
      "about",
      "O laboratório",
      "Laboratório de Prótese Dentária " + site.name,
    ),
    section("services", "Prótese dentária", ""),
    section("process", "Do pedido à entrega.", "", [
      item(
        "Receção",
        "O pedido reúne a clínica, o médico e os trabalhos a realizar.",
      ),
      item(
        "Planeamento",
        "A cada trabalho corresponde uma sequência de etapas.",
      ),
      item(
        "Produção",
        "O colaborador assume a etapa e regista a sua execução.",
      ),
      item("Controlo de qualidade", ""),
      item("Entrega", "A clínica pode acompanhar a conclusão no portal."),
    ]),
    section(
      "materials",
      "Uma encomenda. Vários olhares.",
      "O sistema PI4 liga o laboratório e as clínicas. Cada trabalho tem o seu histórico. A clínica acompanha a evolução do pedido no portal.",
    ),
    section(
      "portfolio",
      "A matéria sob a luz.",
      "Compare superfícies, rode a peça e separe os componentes deste estudo digital.",
    ),
    section("team", "Catarina Domingos", ""),
    section("contacts", "Vamos conversar.", ""),
  ]
  const sections = site.sections.slice()
  for (const entry of template) {
    if (!sections.some((s) => s.kind === entry.kind && s.visible))
      sections.push(entry)
  }
  return { ...site, sections }
}

// Public sample data never reads a draft or participates in a save.
export function demoContent(site: SiteContent): SiteContent {
  const pending: Partial<Record<SectionKind, string>> = {
    about:
      "História, missão, valores e fotografias das instalações a confirmar com o laboratório.",
    services:
      "Especializações, materiais e galeria de trabalhos a selecionar com a equipa.",
    team: "Apresentação, funções e retratos sujeitos a aprovação.",
    contacts:
      "Morada, horário, telefone e email a confirmar. O portal está disponível para as clínicas.",
  }
  return {
    ...site,
    sections: site.sections.map((s) =>
      pending[s.kind] ? { ...s, text: pending[s.kind]! } : s,
    ),
  }
}
