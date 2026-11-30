import { useEffect, useState } from "react";
import { api, type TipoTrabalho } from "./api";

function gerarSlug(nome: string) {
  return nome.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
}

export default function TiposTrabalho() {
  const [tipos, setTipos] = useState<TipoTrabalho[]>([]);
  const [aCarregar, setACarregar] = useState(true);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [aCriar, setACriar] = useState(false);
  const [nome, setNome] = useState("");
  const [descricao, setDescricao] = useState("");
  const [etapas, setEtapas] = useState<string[]>([""]);

  const carregar = async () => {
    setACarregar(true);
    try { setTipos(await api.listarTipos()); setErro(""); }
    catch (e) { setErro(e instanceof Error ? e.message : "Erro ao carregar."); }
    finally { setACarregar(false); }
  };
  useEffect(() => { void carregar(); }, []);

  const limparFormulario = () => { setNome(""); setDescricao(""); setEtapas([""]); setACriar(false); };

  const guardar = async () => {
    const nomeLimpo = nome.trim();
    const etapasLimpas = etapas.map(e => e.trim()).filter(Boolean);
    if (!nomeLimpo) { setErro("O nome é obrigatório."); return; }
    if (!etapasLimpas.length) { setErro("Indique pelo menos uma etapa."); return; }
    const slug = gerarSlug(nomeLimpo);
    if (!slug) { setErro("O nome tem de ter letras ou números."); return; }
    try {
      await api.criarTipo({ slug, nome: nomeLimpo, descricao: descricao.trim() || undefined, etapas: etapasLimpas });
      setAviso(`Tipo "${nomeLimpo}" criado.`);
      setErro("");
      limparFormulario();
      await carregar();
    } catch (e) { setErro(e instanceof Error ? e.message : "Erro ao guardar."); }
  };

  const alternarAtivo = async (tipo: TipoTrabalho) => {
    try {
      await api.editarTipo(tipo.id_tipo_trabalho, { ativo: !tipo.ativo });
      setAviso(`${tipo.nome} foi ${tipo.ativo ? "desativado" : "ativado"}.`);
      await carregar();
    } catch (e) { setErro(e instanceof Error ? e.message : "Erro ao atualizar."); }
  };

  const eliminar = async (tipo: TipoTrabalho) => {
    if (!window.confirm(`Eliminar o tipo "${tipo.nome}"? Esta ação não pode ser desfeita.`)) return;
    try {
      await api.eliminarTipo(tipo.id_tipo_trabalho);
      setAviso(`${tipo.nome} foi eliminado.`);
      setErro("");
      await carregar();
    } catch (e) { setErro(e instanceof Error ? e.message : "Erro ao eliminar."); }
  };

  return <div className="page">
    <div className="page-title">
      <div>
        <p className="eyebrow">CONFIGURAÇÃO / BASE DE DADOS</p>
        <h1>Tipos de trabalho (BD)</h1>
        <p>Dados reais lidos e gravados na base de dados através da api.</p>
      </div>
      {!aCriar && <button className="btn btn-primary" onClick={() => { setACriar(true); setAviso(""); }}><span>Novo tipo</span></button>}
    </div>

    {aviso && <div className="inline-feedback"><span>{aviso}</span></div>}
    {erro && <div className="form-error-banner"><span>{erro}</span></div>}

    {aCriar && <section className="panel form-panel">
      <div className="form-grid">
        <label><span>Nome <em>Obrigatório</em></span>
          <input value={nome} onChange={e => setNome(e.target.value)} placeholder="Ex.: Coroa" maxLength={100} /></label>
        <label><span>Identificador</span>
          <input value={gerarSlug(nome)} readOnly placeholder="gerado a partir do nome" /></label>
        <label className="full-field"><span>Descrição</span>
          <textarea value={descricao} onChange={e => setDescricao(e.target.value)} /></label>
      </div>
      <h2>Etapas (pela ordem de produção)</h2>
      {etapas.map((etapa, i) => <div key={i} style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 8 }}>
        <span className="mono">{String(i + 1).padStart(2, "0")}</span>
        <input style={{ flex: 1 }} value={etapa} maxLength={100} placeholder="Nome da etapa"
          onChange={e => setEtapas(etapas.map((x, j) => j === i ? e.target.value : x))} />
        <button className="btn btn-ghost" disabled={etapas.length === 1}
          onClick={() => setEtapas(etapas.filter((_, j) => j !== i))}><span>Remover</span></button>
      </div>)}
      <button className="btn btn-secondary" onClick={() => setEtapas([...etapas, ""])}><span>Adicionar etapa</span></button>
      <div className="form-actions">
        <button className="btn btn-secondary" onClick={limparFormulario}><span>Cancelar</span></button>
        <button className="btn btn-primary" onClick={() => void guardar()}><span>Guardar</span></button>
      </div>
    </section>}

    <div className="panel table-panel">
      <div className="table-wrap"><table>
        <thead><tr><th>Nome</th><th>Identificador</th><th>Etapas</th><th>Estado</th><th></th></tr></thead>
        <tbody>{tipos.map(tipo => <tr key={tipo.id_tipo_trabalho}>
          <td><b>{tipo.nome}</b>{tipo.descricao && <small>{tipo.descricao}</small>}</td>
          <td className="mono">{tipo.slug}</td>
          <td>{tipo.etapas.length ? tipo.etapas.join(" → ") : "—"}</td>
          <td><span className={`badge badge-${tipo.ativo ? "success" : "neutral"}`}>{tipo.ativo ? "Ativo" : "Inativo"}</span></td>
          <td style={{ display: "flex", gap: 8 }}>
            <button className="btn btn-secondary" onClick={() => void alternarAtivo(tipo)}><span>{tipo.ativo ? "Desativar" : "Ativar"}</span></button>
            <button className="btn btn-danger" onClick={() => void eliminar(tipo)}><span>Eliminar</span></button>
          </td>
        </tr>)}</tbody>
      </table></div>
      {aCarregar && <p>A carregar…</p>}
      {!aCarregar && !erro && tipos.length === 0 && <p>Ainda não há tipos de trabalho na base de dados.</p>}
    </div>
  </div>;
}
