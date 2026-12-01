// Funções puras da locomoção: pesos das animações, fase do passo e análise da passada

export const VOLTA = Math.PI * 2

export function limitar(valor, minimo, maximo) {
  return Math.min(maximo, Math.max(minimo, valor))
}

// Ângulo no intervalo [-PI, PI)
export function normalizarAngulo(angulo) {
  let a = (angulo + Math.PI) % VOLTA
  if (a < 0) a += VOLTA
  return a - Math.PI
}

// Velocidade com aceleração e frenagem limitadas (m/s²)
export function aproximarVelocidade(atual, alvo, aceleracao, frenagem, dt) {
  if (alvo > atual) return Math.min(alvo, atual + aceleracao * dt)
  return Math.max(alvo, atual - frenagem * dt)
}

// Pesos de parado, andar e correr pela velocidade, com as velocidades naturais de cada clipe
export function pesosDaLocomocao(velocidade, andar, correr) {
  if (velocidade <= 0) return { parado: 1, andar: 0, correr: 0 }
  if (velocidade <= andar) {
    const k = velocidade / andar
    return { parado: 1 - k, andar: k, correr: 0 }
  }
  if (velocidade >= correr) return { parado: 0, andar: 0, correr: 1 }
  const k = (velocidade - andar) / (correr - andar)
  return { parado: 0, andar: 1 - k, correr: k }
}

// Distância de um ciclo completo (dois passos) na velocidade atual
export function distanciaPorCiclo(velocidade, andar, correr) {
  if (velocidade <= andar.velocidade) return andar.distanciaPorCiclo
  if (velocidade >= correr.velocidade) return correr.distanciaPorCiclo
  const k = (velocidade - andar.velocidade) / (correr.velocidade - andar.velocidade)
  return andar.distanciaPorCiclo + (correr.distanciaPorCiclo - andar.distanciaPorCiclo) * k
}

// A fase avança na proporção da distância percorrida, o que mantém o pé de apoio parado
export function avancarFase(fase, velocidade, distancia, dt) {
  if (distancia <= 0) return fase
  const proxima = fase + (velocidade / distancia) * dt
  return proxima - Math.floor(proxima)
}

export function tempoDoClipe(fase, deslocamento, duracao) {
  const p = fase + deslocamento
  return (p - Math.floor(p)) * duracao
}

/**
 * Analisa amostras dos pés ao longo de um clipe parado no lugar.
 * Cada amostra: { t, esquerdo: {y, z}, direito: {y, z} }, com a frente em +z.
 * O pé mais baixo é o de apoio; a velocidade com que ele recua é a que o corpo precisa ter.
 */
export function analisarPassada(
  amostras,
  duracao,
  { suavizacao = 2, margemDeContato = 0.03 } = {},
) {
  const n = amostras.length
  const passo = duracao / n
  let chao = Infinity
  for (const a of amostras) chao = Math.min(chao, a.esquerdo.y, a.direito.y)

  const bruto = new Array(n).fill(null)
  for (let i = 0; i < n; i++) {
    const a = amostras[i]
    const b = amostras[(i + 1) % n]
    const pe = a.esquerdo.y <= a.direito.y ? 'esquerdo' : 'direito'
    // Fase de voo da corrida: nenhum pé no chão; o valor é preenchido depois
    if (a[pe].y > chao + margemDeContato) continue
    bruto[i] = Math.max(0, -(b[pe].z - a[pe].z) / passo)
  }
  preencherLacunas(bruto)

  // Média móvel circular, para suavizar a troca do pé de apoio
  const curva = bruto.map((_, i) => {
    let soma = 0
    for (let k = -suavizacao; k <= suavizacao; k++) soma += bruto[(i + k + n) % n]
    return soma / (2 * suavizacao + 1)
  })
  const velocidade = curva.reduce((total, v) => total + v, 0) / n

  // Contato do pé esquerdo: o momento em que ele está mais à frente
  let melhor = amostras[0]
  for (const a of amostras) {
    if (a.esquerdo.z - a.direito.z > melhor.esquerdo.z - melhor.direito.z) melhor = a
  }
  const deslocamento = duracao > 0 ? melhor.t / duracao : 0

  // Distância acumulada desde o contato esquerdo. Inverter esta tabela sincroniza
  // o apoio mesmo nos trechos em que o pé recua mais devagar dentro do ciclo.
  const inicio = Math.round(deslocamento * n)
  const percurso = [0]
  for (let i = 0; i < n; i++) {
    // Atenua variações bruscas na troca de apoio, preservando a distância total.
    const local = 0.7 * velocidade + 0.3 * curva[(inicio + i) % n]
    percurso.push(percurso[i] + local * passo)
  }
  return { velocidade, distanciaPorCiclo: velocidade * duracao, deslocamento, duracao, percurso }
}

// Preenche os valores nulos entre os vizinhos conhecidos, considerando o ciclo fechado
export function preencherLacunas(valores) {
  const n = valores.length
  const conhecidos = []
  for (let i = 0; i < n; i++) if (valores[i] !== null) conhecidos.push(i)
  if (conhecidos.length === 0) return valores.fill(0)
  for (let k = 0; k < conhecidos.length; k++) {
    const de = conhecidos[k]
    const ate = conhecidos[(k + 1) % conhecidos.length]
    const lacuna = (ate - de + n) % n || n
    for (let d = 1; d < lacuna; d++) {
      const f = d / lacuna
      valores[(de + d) % n] = valores[de] * (1 - f) + valores[ate] * f
    }
  }
  return valores
}

export function faseDoApoio(fase, passada) {
  const { percurso, deslocamento, distanciaPorCiclo } = passada
  if (!distanciaPorCiclo) return (fase + deslocamento) % 1
  const alvo = fase * distanciaPorCiclo
  let baixo = 0
  let alto = percurso.length - 1
  while (alto - baixo > 1) {
    const meio = (baixo + alto) >>> 1
    if (percurso[meio] <= alvo) baixo = meio
    else alto = meio
  }
  const intervalo = percurso[alto] - percurso[baixo]
  const fracao = intervalo ? (alvo - percurso[baixo]) / intervalo : 0
  return (deslocamento + (baixo + fracao) / (percurso.length - 1)) % 1
}
