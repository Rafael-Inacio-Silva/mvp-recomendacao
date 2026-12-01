// Medidas e posições da praça, em metros. O centro é a fonte; -z é o norte.
export const LIMITE = 17.5
export const RAIO_JOGADOR = 0.4
export const ALTURA_OLHOS = 1.65

export const FACHADA = { largura: 13, altura: 5.4, profundidade: 3, distancia: 16.5 }

// giro: rotação da fachada, igual à direção do olhar de quem está de frente para ela
export const FACHADAS = [
  {
    id: 'mexicano',
    nome: 'Sabor na Mesa',
    subtitulo: 'Cozinha mexicana',
    eixo: [0, -1],
    giro: 0,
    cores: { detalhe: '#7d3220', faixa: '#fff3df' },
  },
  {
    id: 'indiano',
    nome: 'Casa Masala',
    subtitulo: 'Cozinha indiana',
    eixo: [1, 0],
    giro: -Math.PI / 2,
    cores: { detalhe: '#7a3b5e', faixa: '#fff3df' },
  },
  {
    id: 'shopping',
    nome: 'Shopping',
    subtitulo: 'Mais restaurantes para você',
    eixo: [0, 1],
    giro: Math.PI,
    cores: { detalhe: '#3d4a52', faixa: '#f4f7f8' },
  },
  {
    id: 'clube',
    nome: 'Clube FoodVille',
    subtitulo: 'Cupons',
    eixo: [-1, 0],
    giro: Math.PI / 2,
    cores: { detalhe: '#193c29', faixa: '#f4f1de' },
  },
]

const noEixo = ([ex, ez], distancia) => [ex * distancia, ez * distancia]

// Totem ao lado de cada entrada, em coordenadas da fachada. Os estreitos são levemente
// virados para a porta; o do shopping é largo, fica reto e bloqueia uma área retangular
const DE_RESTAURANTE = { x: 2.33, z: 3.1, giro: -0.22, raio: 0.68 }
export const TOTENS = {
  mexicano: DE_RESTAURANTE,
  indiano: DE_RESTAURANTE,
  shopping: { x: 4.5, z: 3.4, giro: 0, area: [2.24, 0.5] },
  clube: DE_RESTAURANTE,
}
export const ALCANCE_TOTEM = 2.6

// Posição do totem no mundo; o giro é a direção para onde a tela aponta
export function totem(fachada) {
  return noMundo(fachada, TOTENS[fachada.id])
}

// Coordenadas da fachada -> mundo
function noMundo({ eixo, giro }, lugar) {
  const [x, z] = noEixo(eixo, FACHADA.distancia)
  const seno = Math.sin(giro)
  const cosseno = Math.cos(giro)
  return {
    x: x + lugar.x * cosseno + lugar.z * seno,
    z: z - lugar.x * seno + lugar.z * cosseno,
    giro: giro + lugar.giro,
  }
}

// Atendente de cada restaurante, em pé do outro lado do totem, em coordenadas da fachada
export const ATENDENTES = {
  mexicano: { nome: 'Lupe', modelo: 'cliente_mexicano' },
  indiano: { nome: 'Maya', modelo: 'cliente_indiano' },
}
const LUGAR_DO_ATENDENTE = { x: 3.55, z: 3.2, giro: -0.3, raio: 0.35 }
export const ALCANCE_ATENDENTE = 2

// Posição e direção do atendente no mundo
export function atendente(fachada) {
  return noMundo(fachada, LUGAR_DO_ATENDENTE)
}

// O que está ao alcance: o id do totem ou 'chat:<loja>'; entre os dois, vale o mais próximo
export function alvoProximo(ponto) {
  let melhor = null
  for (const fachada of FACHADAS) {
    const opcoes = [[fachada.id, totem(fachada), ALCANCE_TOTEM]]
    if (ATENDENTES[fachada.id])
      opcoes.push(['chat:' + fachada.id, atendente(fachada), ALCANCE_ATENDENTE])
    for (const [id, lugar, alcance] of opcoes) {
      const distancia = Math.hypot(ponto.x - lugar.x, ponto.z - lugar.z)
      if (distancia < alcance && (!melhor || distancia < melhor.distancia))
        melhor = { id, distancia }
    }
  }
  return melhor?.id || null
}

// Lugar de quem olha a tela de frente, à distância pedida
export function emFrenteAoTotem(fachada, distancia) {
  const { x, z, giro } = totem(fachada)
  return { x: x + Math.sin(giro) * distancia, z: z + Math.cos(giro) * distancia, giro }
}

export const INICIO = { x: 0, z: 9.5, giro: 0 }

// Raio do degrau de baixo da fonte, que também é o limite da colisão
export const FONTE = { raio: 2.8 }
export const CANTEIROS = [
  [-12.5, -12.5],
  [12.5, -12.5],
  [-12.5, 12.5],
  [12.5, 12.5],
]
export const TAMANHO_CANTEIRO = 4.4
export const POSTES = [
  [-7, -7],
  [7, -7],
  [-7, 7],
  [7, 7],
]
export const MESAS = [
  [-4.6, -12.2],
  [4.6, -12.2],
  [12.2, -4.6],
  [12.2, 4.6],
]
export const BANCOS = [
  [-5, 0],
  [5, 0],
]
export const BANCO = { largura: 0.8, comprimento: 2.4 }
// Senhora sentada no banco do leste, de frente para a fonte, dando migalhas aos pombos
// Quadril perto da frente do assento, para as pernas ficarem fora do banco
export const SENHORA = { x: BANCOS[1][0] - 0.16, z: BANCOS[1][1] + 0.55, giro: -Math.PI / 2 }
export const POMBOS = { x: BANCOS[1][0] - 1.35, z: BANCOS[1][1] + 0.45, raio: 0.65 }

const caixa = (x, z, largura, comprimento) => ({
  minX: x - largura / 2,
  maxX: x + largura / 2,
  minZ: z - comprimento / 2,
  maxZ: z + comprimento / 2,
})

export const CAIXAS = [
  ...FACHADAS.map(({ eixo }) => {
    const [x, z] = noEixo(eixo, FACHADA.distancia)
    const deLado = eixo[0] !== 0
    return caixa(
      x,
      z,
      deLado ? FACHADA.profundidade : FACHADA.largura,
      deLado ? FACHADA.largura : FACHADA.profundidade,
    )
  }),
  ...CANTEIROS.map(([x, z]) => caixa(x, z, TAMANHO_CANTEIRO, TAMANHO_CANTEIRO)),
  ...BANCOS.map(([x, z]) => caixa(x, z, BANCO.largura, BANCO.comprimento)),
  ...FACHADAS.filter(({ id }) => TOTENS[id].area).map((fachada) => {
    const { x, z } = totem(fachada)
    const [largura, fundo] = TOTENS[fachada.id].area
    // Só nas fachadas norte e sul a largura fica no eixo x
    return fachada.eixo[0] ? caixa(x, z, fundo, largura) : caixa(x, z, largura, fundo)
  }),
]

export const CIRCULOS = [
  { x: 0, z: 0, raio: FONTE.raio },
  // Pés da senhora, que passam da frente do banco
  { x: SENHORA.x - 0.5, z: SENHORA.z, raio: 0.3 },
  ...POSTES.map(([x, z]) => ({ x, z, raio: 0.22 })),
  ...FACHADAS.filter(({ id }) => ATENDENTES[id]).map((fachada) => ({
    ...atendente(fachada),
    raio: LUGAR_DO_ATENDENTE.raio,
  })),
  ...MESAS.map(([x, z]) => ({ x, z, raio: 1.05 })),
  ...FACHADAS.filter(({ id }) => TOTENS[id].raio).map((fachada) => ({
    ...totem(fachada),
    raio: TOTENS[fachada.id].raio,
  })),
]

// Degrau em frente a cada porta: largura e altura; fica entre 1,5 m e 2,4 m à frente da fachada
const DEGRAU = { altura: 0.12, fundo: [1.5, 2.4] }
const LARGURA_DO_DEGRAU = { mexicano: 3.3, indiano: 3.2, shopping: 4.4, clube: 3.2 }

// Altura do piso num ponto: 0 na praça e a altura do degrau quando o ponto está sobre ele
export function alturaDoChao(x, z) {
  for (const { id, eixo } of FACHADAS) {
    // Distância à fachada medida para a praça e deslocamento ao longo dela
    const frente = FACHADA.distancia - (x * eixo[0] + z * eixo[1])
    const lado = Math.abs(x * eixo[1] - z * eixo[0])
    if (
      lado <= LARGURA_DO_DEGRAU[id] / 2 &&
      frente >= DEGRAU.fundo[0] &&
      frente <= DEGRAU.fundo[1]
    ) {
      return DEGRAU.altura
    }
  }
  return 0
}
