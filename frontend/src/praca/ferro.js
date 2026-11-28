import { ExtrudeGeometry, Path, Shape, Vector2 } from 'three'

export const FERRO = { color: '#25302b', metalness: 0.35, roughness: 0.55 }

// Peça de ferro fundido: o desenho plano ganha espessura e bordas chanfradas
export function extrudar(contorno, vaos, espessura, chanfro) {
  const pontos = (lista) => lista.map(([x, y]) => new Vector2(x, y))
  const forma = new Shape(pontos(contorno))
  forma.holes = vaos.map((vao) => new Path(pontos(vao)))
  const geometria = new ExtrudeGeometry(forma, {
    depth: espessura,
    bevelThickness: chanfro,
    bevelSize: chanfro / 3,
    bevelOffset: -chanfro / 3,
    bevelSegments: 2,
  })
  geometria.translate(0, 0, -espessura / 2)
  return geometria
}
