// Colisão no plano do chão: o jogador é um círculo contra caixas alinhadas, círculos e a borda
const limitar = (valor, minimo, maximo) => Math.min(Math.max(valor, minimo), maximo)

function sairDoCirculo(ponto, circulo, raio) {
  const dx = ponto.x - circulo.x
  const dz = ponto.z - circulo.z
  const minimo = circulo.raio + raio
  const distancia = Math.hypot(dx, dz)
  if (distancia >= minimo) return
  // No centro exato, empurra para o sul
  const nx = distancia ? dx / distancia : 0
  const nz = distancia ? dz / distancia : 1
  ponto.x = circulo.x + nx * minimo
  ponto.z = circulo.z + nz * minimo
}

function sairDaCaixa(ponto, caixa, raio) {
  const px = limitar(ponto.x, caixa.minX, caixa.maxX)
  const pz = limitar(ponto.z, caixa.minZ, caixa.maxZ)
  const dx = ponto.x - px
  const dz = ponto.z - pz
  const distancia = Math.hypot(dx, dz)
  if (distancia >= raio) return
  if (distancia > 0) {
    ponto.x = px + (dx / distancia) * raio
    ponto.z = pz + (dz / distancia) * raio
    return
  }
  // Centro dentro da caixa: sai pela face mais próxima
  const saidas = [
    [ponto.x - caixa.minX, 'x', caixa.minX - raio],
    [caixa.maxX - ponto.x, 'x', caixa.maxX + raio],
    [ponto.z - caixa.minZ, 'z', caixa.minZ - raio],
    [caixa.maxZ - ponto.z, 'z', caixa.maxZ + raio],
  ]
  const [, eixo, valor] = saidas.sort((a, b) => a[0] - b[0])[0]
  ponto[eixo] = valor
}

export function resolverColisao(ponto, { caixas, circulos, limite, raio }) {
  for (const caixa of caixas) sairDaCaixa(ponto, caixa, raio)
  for (const circulo of circulos) sairDoCirculo(ponto, circulo, raio)
  ponto.x = limitar(ponto.x, -limite, limite)
  ponto.z = limitar(ponto.z, -limite, limite)
  return ponto
}
