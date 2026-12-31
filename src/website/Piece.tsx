import { useEffect, useRef, useState } from "react"

import type { mount } from "./studio"

export default function Piece({ study = false }: { study?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)

  const [ready, setReady] = useState(false)

  const [material, setMaterial] = useState(0)

  const [wire, setWire] = useState(false)

  const [spread, setSpread] = useState<number | null>(null)

  const [automatic, setAutomatic] = useState(1)

  const [rotation, setRotation] = useState(0)

  const update = useRef(() => {})

  const state = useRef({ material, wire, spread, rotation })

  useEffect(() => {
    state.current = { material, wire, spread, rotation }

    update.current()
  }, [material, wire, spread, rotation])

  useEffect(() => {
    const canvas = ref.current!

    if (
      !window.IntersectionObserver ||
      !window.WebGL2RenderingContext ||
      !window.ResizeObserver
    )
      return

    let studio: ReturnType<typeof mount>,
      active = false,
      closed = false,
      frame = 0,
      loading = false,
      x = 0,
      mix = 0,
      last = 0,
      failed = false

    const reduce = matchMedia("(prefers-reduced-motion: reduce)")

    function redraw() {
      if (frame || failed || !active || !studio) return

      frame = requestAnimationFrame((time) => {
        frame = 0

        if (!active || !studio) return

        const rect = canvas.getBoundingClientRect()

        const amount = study
          ? (state.current.spread ??
            (reduce.matches
              ? 1
              : Math.max(
                  0,
                  Math.min(
                    1,
                    (innerHeight * 0.9 - rect.top) / (0.65 * innerHeight),
                  ),
                )))
          : 0

        if (study && state.current.spread === null)
          setAutomatic(Math.round(amount * 100) / 100)

        const target = state.current.wire ? 1 : 0

        const delta = Math.min(60, time - last) / 520

        last = time

        mix = reduce.matches
          ? target
          : mix + Math.max(-delta, Math.min(delta, target - mix))

        studio.draw(
          state.current.material,
          amount,
          0.58 +
            (state.current.rotation * Math.PI) / 180 +
            (reduce.matches ? 0 : x),
          mix,
        )

        if (Math.abs(target - mix) > 0.001) redraw()

        setReady(true)
      })
    }

    function move(e: PointerEvent) {
      if (reduce.matches || e.pointerType !== "mouse") return

      x =
        e.type === "pointerleave"
          ? 0
          : (e.offsetX / canvas.clientWidth - 0.5) * 0.8

      redraw()
    }

    const observer = new IntersectionObserver(async ([entry]) => {
      active = entry.isIntersecting

      if (active && !studio && !loading) {
        loading = true

        try {
          const mod = await import("./studio")

          if (!closed) studio = mod.mount(canvas, study)
        } catch {
          setReady(false)
        }
      }

      redraw()
    })

    update.current = redraw

    observer.observe(canvas)

    const resize = new ResizeObserver(redraw)

    resize.observe(canvas)

    const lost = () => {
      failed = true
      active = false
      setReady(false)
    }

    canvas.addEventListener("webglcontextlost", lost)

    canvas.addEventListener("pointermove", move)

    canvas.addEventListener("pointerleave", move)

    if (study) document.addEventListener("scroll", redraw, true)

    reduce.addEventListener("change", redraw)

    return () => {
      closed = true
      active = false
      cancelAnimationFrame(frame)
      observer.disconnect()
      resize.disconnect()

      document.removeEventListener("scroll", redraw, true)

      reduce.removeEventListener("change", redraw)

      canvas.removeEventListener("webglcontextlost", lost)

      canvas.removeEventListener("pointermove", move)

      canvas.removeEventListener("pointerleave", move)

      studio?.dispose()
    }
  }, [study])

  return (
    <div className={"dc-piece" + (study ? " dc-study" : "")}>
      <div
        className="dc-stage"
        role="img"
        aria-label="Estudo ilustrativo de coroa, pilar e parafuso. Sem finalidade clínica."
      >
        {!ready && (
          <img
            alt=""
            src={study ? "/study.webp" : "/bite.webp"}
            loading={study ? "lazy" : "eager"}
          />
        )}
        <canvas ref={ref} style={{ opacity: ready ? 1 : 0 }} />
        <span className="dc-index" aria-hidden="true">
          FIG. 0{study ? 2 : 1}
        </span>
      </div>
      <div className="dc-tools">
        {study && (
          <ol>
            <li>
              Coroa ·{" "}
              {ready
                ? wire
                  ? "Malha"
                  : ["Porcelana", "Titânio", "Cromo"][material]
                : "Porcelana"}
            </li>
            <li>Pilar · titânio</li>
            <li>Parafuso · titânio</li>
          </ol>
        )}
        {ready && (
          <>
            <div
              className="dc-finishes"
              aria-label="Acabamento da coroa"
              role="group"
            >
              {["Porcelana", "Titânio", "Cromo"].map((name, i) => (
                <button
                  type="button"
                  key={name}
                  aria-pressed={!wire && i === material}
                  onClick={() => {
                    setMaterial(i)
                    setWire(false)
                  }}
                >
                  {name}
                </button>
              ))}
              <button
                type="button"
                aria-pressed={wire}
                onClick={() => setWire(!wire)}
              >
                Malha
              </button>
            </div>
            {study && (
              <>
                <label>
                  Rotação
                  <input
                    type="range"
                    min="-180"
                    max="180"
                    value={rotation}
                    onChange={(e) => setRotation(+e.target.value)}
                  />
                </label>
                <label>
                  Separação
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={(spread ?? automatic) * 100}
                    onChange={(e) => setSpread(+e.target.value / 100)}
                  />
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setSpread(null)
                    setRotation(0)
                    setWire(false)
                    setMaterial(0)
                  }}
                >
                  Repor vista
                </button>
              </>
            )}
          </>
        )}
        {study && (
          <small>
            Estudo de forma e luz. Modelo ilustrativo sem finalidade clínica.
          </small>
        )}
      </div>
    </div>
  )
}
