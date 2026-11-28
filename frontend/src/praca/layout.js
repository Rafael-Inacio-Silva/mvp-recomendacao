// Medidas e posições da praça, em metros. O centro é a fonte; -z é o norte.
export const LIMITE = 17.5
export const RAIO_JOGADOR = 0.4
export const ALTURA_OLHOS = 1.65
export const ALCANCE_PORTA = 3.5

export const FACHADA = { largura: 13, altura: 5.4, profundidade: 3, distancia: 16.5 }

// giro: rotação da fachada, igual à direção do olhar de quem está de frente para ela
export const FACHADAS = [
  {
    id: 'mexicano',
    nome: 'Sabor na Mesa',
    subtitulo: 'Cozinha mexicana',
    eixo: [0, -1],
    giro: 0,
    cores: { parede: '#c8643c', detalhe: '#7d3220', toldo: '#2f6b4f', faixa: '#fff3df' },
  },
  {
    id: 'indiano',
    nome: 'Casa Masala',
    subtitulo: 'Cozinha indiana',
    eixo: [1, 0],
    giro: -Math.PI / 2,
    cores: { parede: '#e0a02e', detalhe: '#7a3b5e', toldo: '#a8322d', faixa: '#fff3df' },
  },
  {
    id: 'shopping',
    nome: 'Shopping',
    subtitulo: 'Mais restaurantes para você',
    eixo: [0, 1],
    giro: Math.PI,
    cores: { parede: '#aeb8bd', detalhe: '#3d4a52', toldo: '#4f7f95', faixa: '#f4f7f8' },
  },
  {
    id: 'clube',
    nome: 'Clube Garfo Certo',
    subtitulo: 'Cupons',
    eixo: [-1, 0],
    giro: Math.PI / 2,
    cores: { parede: '#2f5c42', detalhe: '#193c29', toldo: '#afbb42', faixa: '#f4f1de' },
  },
]

const noEixo = ([ex, ez], distancia) => [ex * distancia, ez * distancia]

// Ponto em frente à porta, usado para saber se o jogador está perto
export const porta = (fachada) => noEixo(fachada.eixo, 14)
// Onde o jogador reaparece ao sair de uma loja
export const saida = (fachada) => {
  const [x, z] = noEixo(fachada.eixo, 11)
  return { x, z, giro: fachada.giro }
}

export const INICIO = { x: 0, z: 9.5, giro: 0 }

// A fonte é achatada na altura para não esconder as fachadas
export const FONTE = { escala: [5.6, 3.1, 5.6], raio: 2.8 }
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
]

export const CIRCULOS = [
  { x: 0, z: 0, raio: FONTE.raio },
  ...POSTES.map(([x, z]) => ({ x, z, raio: 0.22 })),
  ...MESAS.map(([x, z]) => ({ x, z, raio: 1.05 })),
]
