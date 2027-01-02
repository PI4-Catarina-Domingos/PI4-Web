import {complete,editorial} from "./website/edition"
import { useState } from "react"
import { adminRequest } from "./adminUsers"
import {
  mediaPath, newSection, sectionKinds, type MediaKind, type SectionKind,
  type SiteContent, type SiteItem, type SiteSection,
} from "./website/content"

type FileData = { url: string; kind: MediaKind }
type Run = (action: () => Promise<void>) => void

function MediaPicker({ value, label, onChange, logo = false, run }: {
  value: FileData; label: string; onChange: (file: FileData) => void; logo?: boolean; run: Run
}) {
  const images = ["image/jpeg", "image/png", "image/webp"]
  const allowed = logo ? images : [...images, "video/mp4", "model/gltf-binary", ".glb"]
  async function upload(file: File) {
    if (!file.size || file.size > 4 * 1024 * 1024) throw new Error("Escolha um ficheiro entre 1 byte e 4 MB.")
    if (!allowed.includes(file.type) && (logo || !file.name.toLowerCase().endsWith(".glb"))) {
      throw new Error("O formato do ficheiro não é compatível.")
    }
    const body = new FormData()
    body.set("file", file)
    const { data } = await adminRequest<{ data: FileData }>("/api/v1/admin/site/media", { method: "POST", body })
    if (!mediaPath(data.url, true) || (logo && data.kind !== "image")) throw new Error("Ficheiro inválido.")
    onChange(data)
  }
  return <div className="cms-media">
    {value.url && (value.kind === "image" ?
      <img src={mediaPath(value.url, true)} alt={"Pré-visualização de " + label} /> :
      <span>{value.kind === "video" ? "Vídeo MP4" : "Modelo 3D GLB"}</span>)}
    <label>{label} · JPEG, PNG, WebP{!logo && ", MP4, GLB"} · Até 4 MB
      <input type="file" accept={allowed.join(",")} onChange={event => {
        const input = event.currentTarget
        const file = input.files?.[0]
        input.value = ""
        if (file) run(() => upload(file))
      }} />
    </label>
    {value.url && <button className="btn btn-secondary" onClick={() => onChange({ url: "", kind: "image" })}>
      Retirar ficheiro
    </button>}
  </div>
}

function move<T>(list: T[], from: number, to: number) {
  const copy = [...list]
  copy.splice(to, 0, ...copy.splice(from, 1))
  return copy
}

function Position({ index, total, name, onMove, onRemove }: {
  index: number; total: number; name: string; onMove: (to: number) => void; onRemove: () => void
}) {
  const label = name + " " + (index + 1)
  return <div className="cms-actions">
    <button className="btn btn-secondary" disabled={!index} aria-label={"Subir " + label}
      onClick={() => onMove(index - 1)}>↑ Subir</button>
    <button className="btn btn-secondary" disabled={index >= total - 1} aria-label={"Descer " + label}
      onClick={() => onMove(index + 1)}>↓ Descer</button>
    <button className="btn btn-secondary" aria-label={"Remover " + label}
      onClick={() => { if (window.confirm("Remover " + label + " do rascunho?")) onRemove() }}>Remover</button>
  </div>
}

function Fields({ value, onChange }: {
  value: { title: string; text: string }; onChange: (patch: Partial<{ title: string; text: string }>) => void
}) {
  return <>
    <label>Título
      <input value={value.title} required maxLength={160} onChange={event => onChange({ title: event.target.value })} />
    </label>
    <label>Texto
      <textarea value={value.text} rows={3} maxLength={3000} onChange={event => onChange({ text: event.target.value })} />
    </label>
  </>
}

function Items({ items, setItems, run }: {
  items: SiteItem[]; setItems: (items: SiteItem[]) => void; run: Run
}) {
  return <>
    {items.map((item, index) => {
      function update(patch: Partial<SiteItem>) {
        setItems(items.map((entry, pos) => pos === index ? { ...entry, ...patch } : entry))
      }
      return <fieldset className="cms-item" key={index}>
        <legend>Elemento {index + 1}</legend>
        <Position index={index} total={items.length} name="elemento"
          onMove={to => setItems(move(items, index, to))}
          onRemove={() => setItems(items.filter((_, pos) => pos !== index))} />
        <Fields value={item} onChange={update} />
        <label>Ligação opcional · HTTPS, mailto: ou tel: sem espaços
          <input value={item.link} maxLength={1024} inputMode="url" onChange={event => update({ link: event.target.value })} />
        </label>
        <MediaPicker value={{ url: item.media, kind: item.mediaKind }} label="Imagem, vídeo ou modelo" run={run}
          onChange={file => update({ media: file.url, mediaKind: file.kind, alt: "" })} />
        {item.media && <label>Descrição acessível do ficheiro
          <input required value={item.alt} maxLength={160} onChange={event => update({ alt: event.target.value })} />
        </label>}
      </fieldset>
    })}
    <button className="btn btn-secondary" disabled={items.length >= 40}
      onClick={() => setItems([...items, { title: "", text: "", link: "", mediaKind: "image", media: "", alt: "" }])}>
      + Adicionar elemento
    </button>
  </>
}

export default function CmsEditor({ site, change, run }: {
  site: SiteContent; change: (next: SiteContent) => void; run: Run
}) {
  const [selected, setSelected] = useState(-1)
  const [kind, setKind] = useState<SectionKind>("about")
  const sections = site.sections
  const active = sections[selected]
  const existing = editorial[kind] ? sections.findIndex(entry => entry.kind === kind) : -1
  function update(patch: Partial<SiteSection>) {
    change({ ...site, sections: sections.map((entry, index) => index === selected ? { ...entry, ...patch } : entry) })
  }
  return <div className="cms-layout">
    <div className="cms-index">
        <button type="button" disabled={complete(site).sections.length>20 || complete(site).sections.length===sections.length} onClick={()=>{change(complete(site));setSelected(-1)}}>Completar capítulos Dental Couture</button>
        <small>Acrescenta modelos editáveis ao rascunho. Reveja os textos e oculte capítulos sem aprovação antes de publicar.</small>
      <button aria-pressed={!active} onClick={() => setSelected(-1)}>Identidade e SEO</button>
      {sections.map((entry, index) =>
        <button key={index} aria-pressed={selected === index} onClick={() => setSelected(index)}>
          {index + 1}. {sectionKinds[entry.kind][0]}{!entry.visible && " · Oculta"}
          <small>{entry.title}</small>
        </button>
      )}
      <label>Nova secção
        <select value={kind} onChange={event => setKind(event.target.value as SectionKind)}>
          {Object.entries(sectionKinds).map(([id, [label]]) => <option value={id} key={id}>{label}</option>)}
        </select>
      </label>
      <button className="btn btn-secondary" disabled={sections.length >= 20 || existing >= 0} onClick={() => {
        change({ ...site, sections: [...sections, newSection(kind)] })
        setSelected(sections.length)
      }}>+ Adicionar secção</button>
      {existing >= 0 && <button className="btn btn-secondary" type="button" onClick={() => setSelected(existing)}>
        Editar secção existente{sections[existing].visible ? "" : " (oculta)"}
      </button>}
    </div>
    {!active ? <div className="cms-fields">
      <h2>Identidade e SEO</h2>
      <label>Nome institucional
        <input required value={site.name} maxLength={160} onChange={event => change({ ...site, name: event.target.value })} />
      </label>
      <MediaPicker logo label="Imagem de partilha (SEO)" run={run} value={{ url: site.logo, kind: "image" }}
        onChange={file => change({ ...site, logo: file.url })} />
      <p>Sem imagem, a partilha utiliza o logótipo. A assinatura do site mantém a geometria original.</p>
      <label>Título nos motores de pesquisa
        <input value={site.seoTitle} maxLength={160} onChange={event => change({ ...site, seoTitle: event.target.value })} />
      </label>
      <label>Descrição para pesquisa e partilha
        <textarea value={site.seoDescription} maxLength={320} rows={3}
          onChange={event => change({ ...site, seoDescription: event.target.value })} />
      </label>
    </div> : <div className="cms-fields">
      <h2>{editorial[active.kind]} · {sectionKinds[active.kind][0]}</h2>
      <p>{({home:"O primeiro elemento com ligação, na primeira posição, define o botão da capa. Os outros destacam serviços.",about:"Use os elementos para história, missão, visão, valores e fotografias.",services:"Adicione especialidades, materiais, acabamentos e imagens aprovadas.",process:"Um elemento por etapa, na ordem de execução.",materials:"Descreva apenas os equipamentos e processos confirmados.",portfolio:"Inclui o explorador 3D. Adicione a galeria aprovada abaixo.",team:"Indique o nome, função, biografia e fotografia autorizada de cada pessoa.",contacts:"Adicione morada, telefone, email, horários e redes sociais. Use ligações tel:, mailto: ou HTTPS."} as Record<string,string>)[active.kind] }</p>
      <Position name="secção" index={selected} total={sections.length}
        onMove={to => { change({ ...site, sections: move(sections, selected, to) }); setSelected(to) }}
        onRemove={() => {
          change({ ...site, sections: sections.filter((_, index) => index !== selected) })
          setSelected(-1)
        }} />
      <label className="cms-check">
        <input type="checkbox" checked={active.visible} onChange={event => update({ visible: event.target.checked })} />
        Visível no website após publicação
      </label>
      <Fields value={active} onChange={update} />
      <Items items={active.items} setItems={items => update({ items })} run={run} />
    </div>}
  </div>
}
