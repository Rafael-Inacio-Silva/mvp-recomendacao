import { LatheGeometry, Vector2 } from 'three'
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'

// Gira o perfil [raio, altura] em volta do eixo; a textura é medida em metros ao longo dele
export function tornear(perfil, lados, voltas, giro = 0) {
  const pontos = perfil.map(([r, y]) => new Vector2(r, y))
  const lisa = new LatheGeometry(pontos, lados, giro)
  const percurso = [0]
  for (let j = 1; j < pontos.length; j++) {
    percurso.push(percurso[j - 1] + pontos[j].distanceTo(pontos[j - 1]))
  }
  const uv = lisa.getAttribute('uv')
  for (let i = 0; i <= lados; i++) {
    for (let j = 0; j < pontos.length; j++) {
      uv.setXY(i * pontos.length + j, (i / lados) * voltas, percurso[j])
    }
  }
  // Mantém as quinas das molduras e dos lados marcadas
  const marcada = toCreasedNormals(lisa, Math.PI / 5)
  lisa.dispose()
  return marcada
}
