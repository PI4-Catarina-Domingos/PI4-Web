import { useState } from "react";

export type Dentition = "permanent" | "primary";

// Patient's right on the left of the diagram. Codes identify teeth only.
const arches = {
  permanent: [[18,17,16,15,14,13,12,11,21,22,23,24,25,26,27,28],
              [48,47,46,45,44,43,42,41,31,32,33,34,35,36,37,38]],
  primary: [[55,54,53,52,51,61,62,63,64,65],
            [85,84,83,82,81,71,72,73,74,75]],
};

type Props = {
  dentition: Dentition;
  selected: readonly number[];
  onChange?: (selection: number[]) => void;
};

export default function Odontogram({ dentition, selected, onChange }: Props) {
  const rows = arches[dentition];
  const visible = rows.flat().filter(code => selected.includes(code));
  return <div className="fdi-grid">
    {rows.map((codes, index) => <fieldset key={index}>
      <legend>Arcada {index === 0 ? "superior" : "inferior"}</legend>
      <div className="fdi-arch">
        {["Direita", "Esquerda"].map((side, half) => <div key={side} className="fdi-half">
          <small>{side}</small>
          <div className="fdi-teeth">
            {codes.slice(half * codes.length / 2, (half + 1) * codes.length / 2).map(code =>
              <button type="button" key={code} disabled={!onChange}
                aria-label={"Dente " + code} aria-pressed={visible.includes(code)}
                onClick={() => onChange?.(visible.includes(code) ?
                  visible.filter(tooth => tooth !== code) : [...visible, code])}>
                <svg width="26" height="26" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M12 3c-2-2-7-1-8 3-1 4 2 5 2 9 0 3 1 6 3 6 2 0 1-6 3-6s1 6 3 6c2 0 3-3 3-6 0-4 3-5 2-9-1-4-6-5-8-3Z" />
                </svg>
                {code}
              </button>)}
          </div>
        </div>)}
      </div>
    </fieldset>)}
    <div className="private-actions">
      <output aria-live="polite">{visible.length ? "Seleção · " + visible.join(", ") : "Nenhum dente selecionado"}</output>
      {onChange && <button className="btn btn-secondary" type="button" disabled={!visible.length}
        onClick={() => onChange([])}>Limpar seleção</button>}
    </div>
  </div>;
}

export function OdontogramPreview() {
  const [dentition, choose] = useState<Dentition>("permanent");
  const [selected, select] = useState<number[]>([]);
  return <details className="panel form-panel op-panel fdi-preview"
    onToggle={event => { if (!event.currentTarget.open) select([]); }}>
    <summary>Odontograma · pré-visualização técnica</summary>
    <p>Numeração FDI / ISO 3950 em avaliação clínica. Experimente selecionar dentes sem associar paciente, encomenda ou trabalho.
      A seleção perde-se ao fechar o painel ou mudar a dentição.</p>
    <label>Dentição
      <select value={dentition} onChange={event => {
        choose(event.target.value === "primary" ? "primary" : "permanent");
        select([]);
      }}>
        <option value="permanent">Permanente</option>
        <option value="primary">Decídua</option>
      </select>
    </label>
    <Odontogram dentition={dentition} selected={selected} onChange={select} />
  </details>;
}
