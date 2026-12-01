import { AnimationClip, Quaternion } from 'three'

// Amplia o giro de um osso em torno da posição média que ele tem no clipe
export function ampliarGiros(valores, fator) {
  const media = new Quaternion(0, 0, 0, 0)
  const q = new Quaternion()
  const primeiro = new Quaternion().fromArray(valores, 0)
  for (let i = 0; i < valores.length; i += 4) {
    q.fromArray(valores, i)
    // q e -q são o mesmo giro; a soma precisa deles do mesmo lado
    const sinal = q.dot(primeiro) < 0 ? -1 : 1
    media.set(
      media.x + sinal * q.x,
      media.y + sinal * q.y,
      media.z + sinal * q.z,
      media.w + sinal * q.w,
    )
  }
  media.normalize()
  const inversa = media.clone().invert()
  const saida = new Float32Array(valores.length)
  for (let i = 0; i < valores.length; i += 4) {
    const desvio = inversa.clone().multiply(q.fromArray(valores, i))
    if (desvio.w < 0) desvio.set(-desvio.x, -desvio.y, -desvio.z, -desvio.w)
    const meio = Math.acos(Math.min(1, desvio.w))
    const seno = Math.sin(meio)
    if (seno > 1e-6) {
      const escala = Math.sin(meio * fator) / seno
      desvio.set(desvio.x * escala, desvio.y * escala, desvio.z * escala, Math.cos(meio * fator))
    }
    media.clone().multiply(desvio).toArray(saida, i)
  }
  return saida
}

// Cópia do clipe com o balanço maior nos ossos indicados: { nome do nó: fator }
export function alongarPassada(clipe, fatores) {
  const trilhas = clipe.tracks.map((trilha) => {
    const [no, propriedade] = trilha.name.split('.')
    const copia = trilha.clone()
    if (propriedade === 'quaternion' && fatores[no])
      copia.values = ampliarGiros(trilha.values, fatores[no])
    return copia
  })
  return new AnimationClip(clipe.name, clipe.duration, trilhas)
}
