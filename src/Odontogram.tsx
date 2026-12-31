import { useState } from "react"
export type Dentition = "permanent" | "primary"
// Patient's right on the left of the diagram. Codes identify teeth only.
const arches = {
  permanent: [
    [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28],
    [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38],
  ],
  primary: [
    [55, 54, 53, 52, 51, 61, 62, 63, 64, 65],
    [85, 84, 83, 82, 81, 71, 72, 73, 74, 75],
  ],
}
const anatomy = {
  incisivo: [
    "M7 3 Q12 2 17 3 L16 10 Q15 12 13 24 Q12 28 11 24 Q9 12 8 10 Z",
    "M8 9 Q12 11 16 9",
  ],
  canino: [
    "M5 6 12 2 19 6 Q18 10 16 13 L13 25 Q12 28 11 25 L8 13 Z",
    "M7 10 Q12 13 17 10 M12 4 V10",
  ],
  "pré-molar": [
    "M4 6 Q6 0 12 5 Q18 0 20 6 L18 13 17 23 Q16 26 15 23 L12 15 9 23 Q8 26 7 23 L6 13 Z",
    "M6 10 Q12 13 18 10 M12 5 V8",
  ],
  molar: [
    "M2 7 Q2 1 8 4 Q12 1 16 4 Q22 1 22 7 L20 14 19 23 Q17 26 16 22 L13 15 12 21 10 16 7 23 Q5 26 4 22 L3 14 Z",
    "M4 11 Q12 14 20 11 M8 4 L9 8 15 8 16 4 M12 8 V11",
  ],
}
function morphology(code: number) {
  const pos = code % 10
  return pos < 3
    ? "incisivo"
    : pos === 3
      ? "canino"
      : code < 50 && pos < 6
        ? "pré-molar"
        : "molar"
}
function Tooth({ code }: { code: number }) {
  const kind = morphology(code)
  const [outline, ridge] = anatomy[kind]
  return (
    <svg
      width="26"
      height="32"
      aria-hidden="true"
      viewBox="0 0 24 28"
      stroke="currentColor"
      fill="none"
      strokeWidth="1.25"
      strokeLinejoin="round"
      data-kind={kind}
    >
      <path d={outline} fill="currentColor" fillOpacity=".08" />
      <path d={ridge} strokeWidth=".95" />
    </svg>
  )
}
type Props = {
  dentition: Dentition
  selected: readonly number[]
  onChange?: (selection: number[]) => void
}
export default function Odontogram({ dentition, selected, onChange }: Props) {
  const [focus, inspect] = useState<number>()
  const rows = arches[dentition]
  const visible = rows.flat().filter((code) => selected.includes(code))
  return (
    <div className="fdi-grid">
      {rows.map((codes, index) => (
        <fieldset key={index}>
          <legend>Arcada {index === 0 ? "superior" : "inferior"}</legend>
          <div className="fdi-arch">
            {["Direita", "Esquerda"].map((side, half) => (
              <div key={side} className="fdi-half">
                <small>
                  Q{Math.floor(codes[(half * codes.length) / 2] / 10)} · {side}
                </small>
                <div className="fdi-teeth">
                  {codes
                    .slice(
                      (half * codes.length) / 2,
                      ((half + 1) * codes.length) / 2,
                    )
                    .map((code) => (
                      <button
                        type="button"
                        key={code}
                        disabled={!onChange}
                        title={code + " · " + morphology(code)}
                        onFocus={() => inspect(code)}
                        onMouseEnter={() => inspect(code)}
                        aria-label={"Dente " + code + " · " + morphology(code)}
                        aria-pressed={visible.includes(code)}
                        onClick={() =>
                          onChange?.(
                            visible.includes(code)
                              ? visible.filter((tooth) => tooth !== code)
                              : [...visible, code],
                          )
                        }
                      >
                        <Tooth code={code} />
                        {code}
                      </button>
                    ))}
                </div>
              </div>
            ))}
          </div>
        </fieldset>
      ))}
      <div className="os-legend">
        <span>○ Disponível　 ● Selecionado</span>
        <b aria-live="polite">
          {focus && rows.flat().includes(focus)
            ? "FDI " +
              focus +
              " · " +
              morphology(focus) +
              " · quadrante " +
              Math.floor(focus / 10)
            : "Foque um dente para o identificar"}
        </b>
      </div>
      <div className="private-actions">
        <output aria-live="polite">
          {visible.length
            ? "Seleção · " + visible.join(", ")
            : "Nenhum dente selecionado"}
        </output>
        {onChange && (
          <button
            className="btn btn-secondary"
            type="button"
            disabled={!visible.length}
            onClick={() => onChange([])}
          >
            Limpar seleção
          </button>
        )}
      </div>
    </div>
  )
}
export function OdontogramPreview() {
  const [dentition, choose] = useState<Dentition>("permanent")
  const [selected, select] = useState<number[]>([])
  return (
    <details
      className="panel form-panel op-panel fdi-preview"
      onToggle={(event) => {
        if (!event.currentTarget.open) select([])
      }}
    >
      <summary>Odontograma · pré-visualização técnica</summary>
      <p>
        Numeração FDI / ISO 3950 em avaliação clínica. Experimente selecionar
        dentes sem associar paciente, encomenda ou trabalho. A seleção perde-se
        ao fechar o painel ou mudar a dentição.
      </p>
      <label>
        Dentição
        <select
          value={dentition}
          onChange={(event) => {
            choose(event.target.value === "primary" ? "primary" : "permanent")
            select([])
          }}
        >
          <option value="permanent">Permanente</option>
          <option value="primary">Decídua</option>
        </select>
      </label>
      <Odontogram dentition={dentition} selected={selected} onChange={select} />
    </details>
  )
}
