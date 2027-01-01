import * as T from "three"

// Radial sections travel from the fitting face to the occlusal basin.

// The lobes are sculptural, not an anatomical reference.

function crown() {
  const shape = new T.SphereGeometry(1, 112, 72)

  const p = shape.attributes.position

  for (let i = 0; i < p.count; i++) {
    const u = shape.attributes.uv.getX(i) * Math.PI * 2

    const t = shape.attributes.uv.getY(i)

    const r = Math.pow(Math.sin(Math.PI * t), 0.31)

    const lobe = Math.cos(4 * u + 0.26) * 0.5 + 0.5

    const w = r * (0.72 + 0.37 * t + 0.12 * lobe + 0.042 * Math.sin(3 * u))

    const y =
      -0.82 * Math.cos(t * Math.PI) +
      Math.pow(t, 4) * r * (0.52 * lobe + 0.11 * Math.cos(2 * u)) -
      0.29 * Math.pow(t, 16)

    p.setXYZ(i, -w * Math.cos(u), y, w * 0.91 * Math.sin(u))
  }

  shape.computeVertexNormals()

  return shape
}

export function mount(canvas: HTMLCanvasElement, study: boolean) {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true })

  if (!gl) return

  const renderer = new T.WebGLRenderer({
    canvas,
    context: gl,
    alpha: true,
    antialias: true,
  })

  renderer.toneMapping = T.ACESFilmicToneMapping

  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(32, 1, 0.1, 50)

  camera.position.set(0, 2.1, study ? 10 : 7.6)

  camera.lookAt(0, 0, 0)

  const group = new T.Group()

  scene.add(group)

  const softbox = document.createElement("canvas")

  softbox.width = 1024
  softbox.height = 512

  const c = softbox.getContext("2d")!

  c.fillStyle = "#101116"
  c.fillRect(0, 0, 1024, 512)

  for (const [x, w, h] of [
    [5, 110, 400],
    [230, 260, 175],
    [600, 30, 360],
    [815, 96, 320],
    [950, 5, 390],
  ]) {
    const g = c.createLinearGradient(x, 0, x + w, 0)

    g.addColorStop(0, "#343439")
    g.addColorStop(0.85, "#fff9ee")
    g.addColorStop(1, "white")

    c.fillStyle = g
    c.fillRect(x, 12, w, h)
  }

  const env = new T.CanvasTexture(softbox)

  env.mapping = T.EquirectangularReflectionMapping

  env.colorSpace = T.SRGBColorSpace

  scene.environment = env

  function key(color: number, x: number, y: number, z: number, power: number) {
    const light = new T.DirectionalLight(color, power)

    light.position.set(x, y, z)
    scene.add(light)
  }

  key(0xffefd7, -4, 4, 1, 2.1)
  key(0xdeeaff, 4, 2, -3, 3.8)
  key(0xffce95, 0, -2, -2, 1.1)

  const enamel = new T.MeshPhysicalMaterial({
    clearcoat: 1,
    clearcoatRoughness: 0.18,
  })

  const titanium = new T.MeshStandardMaterial({
    color: 0xbfc4ce,
    roughness: 0.27,
    metalness: 0.92,
  })

  const gold = new T.MeshStandardMaterial({
    color: 0xe6bc84,
    roughness: 0.22,
    metalness: 0.92,
  })

  function part(
    geometry: T.BufferGeometry,
    material: T.Material,
    y: number,
    parent = group,
  ) {
    const mesh = new T.Mesh(geometry, material)

    mesh.position.y = y
    parent.add(mesh)
    return mesh
  }

  const tooth = part(crown(), enamel, 0.83)

  const grid = new T.LineSegments(
    new T.WireframeGeometry(tooth.geometry),
    new T.LineBasicMaterial({ color: 0xbba17c, transparent: true }),
  )

  group.add(grid)

  const collar = new T.Group(),
    root = new T.Group()

  group.add(collar, root)

  const turn = (pts: number[][], parent: T.Group, m = titanium) =>
    part(
      new T.LatheGeometry(
        pts.map(([x, y]) => new T.Vector2(x, y)),
        80,
      ),
      m,
      0,
      parent,
    )

  turn(
    [
      [0, -0.43],
      [0.38, -0.43],
      [0.52, -0.25],
      [0.52, -0.14],
      [0.46, -0.08],
      [0.46, 0.22],
      [0, 0.22],
    ],
    collar,
  )

  turn(
    [
      [0.47, -0.19],
      [0.55, -0.17],
      [0.55, -0.09],
      [0.48, -0.065],
    ],
    collar,
    gold,
  )

  turn(
    [
      [0, -1.79],
      [0.13, -1.77],
      [0.23, -1.62],
      [0.32, -0.55],
      [0.39, -0.47],
      [0.39, -0.38],
      [0, -0.38],
    ],
    root,
  )

  const helix = Array.from({ length: 481 }, (_, i) => {
    const t = i / 480,
      a = t * 20 * Math.PI,
      r = 0.226 + 0.105 * t

    return new T.Vector3(r * Math.cos(a), -1.62 + t * 1.09, r * Math.sin(a))
  })

  part(
    new T.TubeGeometry(new T.CatmullRomCurve3(helix), 480, 0.049, 8),
    titanium,
    0,
    root,
  )

  let width = 0

  function draw(material: number, spread: number, angle: number, wire: number) {
    const size = Math.max(
      1,
      Math.min(
        navigator.hardwareConcurrency <= 4 ? 760 : 1350,
        Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 1.65)),
      ),
    )

    if (width !== size) {
      renderer.setSize(size, size, false)
      width = size
    }

    enamel.color.set([0xfff5e5, 0xaab1bd, 0xeeeeee][material])

    enamel.metalness = [0.06, 0.87, 1][material]

    enamel.roughness = [0.29, 0.39, 0.11][material]

    enamel.clearcoat = material === 0 ? 1 : 0

    enamel.transparent = wire > 0
    enamel.opacity = 1 - 0.93 * wire

    grid.visible = wire > 0
    grid.material.opacity = 0.42 * wire

    group.rotation.set(0.16, angle, -0.31)

    tooth.position.y = grid.position.y = 0.83 + spread * 0.64

    root.position.y = -spread * 0.64

    renderer.render(scene, camera)
  }

  return {
    draw,
    dispose() {
      group.traverse((o) => {
        if (o instanceof T.Mesh || o instanceof T.LineSegments)
          o.geometry.dispose()
      })

      for (const m of [enamel, titanium, gold, grid.material, env]) m.dispose()

      renderer.dispose()
    },
  }
}
