export const sectionKinds = {
  home: ["Início", "inicio"],
  about: ["O laboratório", "laboratorio"],
  services: ["Serviços", "trabalho"],
  portfolio: ["Experiência", "portfolio"],
  materials: ["Tecnologia", "materiais"],
  process: ["Processo", "processo"],
  team: ["Equipa", "equipa"],
  contacts: ["Contactos", "contactos"],
  location: ["Localização", "localizacao"],
  hours: ["Horários", "horarios"],
  social: ["Redes sociais", "redes"],
} as const

export type SectionKind = keyof typeof sectionKinds
export type MediaKind = "image" | "video" | "model"
export type SiteItem = {
  title: string
  text: string
  media: string
  mediaKind: MediaKind
  alt: string
  link: string
}
export type SiteSection = {
  kind: SectionKind
  title: string
  text: string
  visible: boolean
  items: SiteItem[]
}
export type SiteContent = {
  name: string
  seoTitle: string
  seoDescription: string
  logo: string
  sections: SiteSection[]
}

export function newSection(kind: SectionKind): SiteSection {
  return { kind, title: sectionKinds[kind][0], text: "", visible: true, items: [] }
}

export const defaultSite: SiteContent = {
  name: "Catarina Domingos",
  seoTitle: "Catarina Domingos | Laboratório de Prótese Dentária",
  seoDescription: "Website institucional e áreas reservadas do Laboratório de Prótese Dentária Catarina Domingos.",
  logo: "",
  sections: [{
    ...newSection("home"),
    title: "A precisão tem forma.",
    text: "Laboratório de Prótese Dentária Catarina Domingos",
  }],
}

// Client-side guard for both saved content and unsaved administrator previews.
export function mediaPath(value: string, preview: boolean) {
  if (!/^\/api\/v1\/public\/media\/[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value)) return ""
  return preview ? value.replace("/public/media/", "/admin/site/media/") : value
}

export function safeLink(value: string): string {
  if (/^mailto:[^\s@?&%#]+@[^\s@?&%#]+$/.test(value) || /^tel:\+?[0-9()-]{3,30}$/.test(value)) return value
  if (!/^https:\/\/[^\s\\]+$/.test(value) || /%0[ad]/i.test(value)) return ""
  try {
    const url = new URL(value)
    return url.username || url.password ? "" : url.href
  } catch {
    return ""
  }
}

function validText(text: string, limit: number, required = false) {
  return typeof text === "string" && (!required || !!text.trim()) &&
    [...text].length <= limit && !/[<>\u0000-\u0008\u000b-\u001f\u007f]/.test(text)
}

export function contentError(site: SiteContent, editing = false): string {
  if (!site || !validText(site.name, 160, true) || !validText(site.seoTitle, 160) ||
    !validText(site.seoDescription, 320) || typeof site.logo !== "string" ||
    (site.logo && !mediaPath(site.logo, false))) {
    return "Verifique o nome, o logótipo e os campos de SEO. Use apenas texto simples."
  }
  if (!Array.isArray(site.sections) || site.sections.length > 20) return "Verifique o número de secções."
  for (const [index, section] of site.sections.entries()) {
    if (!section || !Object.prototype.hasOwnProperty.call(sectionKinds, section.kind) || !validText(section.title, 160, true) ||
      !validText(section.text, 3000) || typeof section.visible !== "boolean" ||
      !Array.isArray(section.items) || section.items.length > 40) {
      return "Verifique o título e o texto da secção " + (index + 1) + ". Use apenas texto simples."
    }
    for (const [position, item] of section.items.entries()) {
      if (!item || !validText(item.title, 160, true) || !validText(item.text, 3000) ||
        !validText(item.alt, 160, editing && !!item.media) || !validText(item.link, 1024) ||
        (item.link && !safeLink(item.link)) || typeof item.media !== "string" ||
        (item.media && !mediaPath(item.media, false)) || !["image", "video", "model"].includes(item.mediaKind)) {
        return section.title + " · Verifique o elemento " + (position + 1) +
          ". Indique um título, uma descrição para cada ficheiro e uma ligação HTTPS, mailto: ou tel: válida."
      }
    }
  }
  return ""
}
