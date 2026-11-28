import { BoxGeometry, ExtrudeGeometry, Path, Shape } from 'three'

// Contorno de um vão em arco: lados retos até o arranque e meio círculo em cima
function tracarArco(caminho, centro, meia, base, arranque) {
  caminho.moveTo(centro - meia, base)
  caminho.lineTo(centro - meia, arranque)
  caminho.absarc(centro, arranque, meia, Math.PI, 0, true)
  caminho.lineTo(centro + meia, base)
  return caminho
}

export function formaEmArco(centro, meia, base, arranque) {
  return tracarArco(new Shape(), centro, meia, base, arranque)
}

export function furoEmArco(centro, meia, base, arranque) {
  return tracarArco(new Path(), centro, meia, base, arranque)
}

// Moldura em volta de um vão em arco; aberta embaixo nas portas e fechada nas janelas
export function molduraEmArco(centro, meia, base, arranque, largura, fechada) {
  const fora = meia + largura
  if (fechada) {
    const forma = formaEmArco(centro, fora, base - largura, arranque)
    forma.holes = [furoEmArco(centro, meia, base, arranque)]
    return forma
  }
  const forma = formaEmArco(centro, fora, base, arranque)
  forma.lineTo(centro + meia, base)
  forma.lineTo(centro + meia, arranque)
  forma.absarc(centro, arranque, meia, 0, Math.PI, false)
  forma.lineTo(centro - meia, base)
  return forma
}

// Ajusta as coordenadas de textura, que estão em metros, ao tamanho coberto pela imagem
function medir(geometria, [largura, altura]) {
  const uv = geometria.getAttribute('uv')
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / largura, uv.getY(i) / altura)
  return geometria
}

export function placaExtrudada(forma, espessura, ladrilho) {
  const geometria = new ExtrudeGeometry(forma, {
    depth: espessura,
    bevelEnabled: false,
    curveSegments: 28,
  })
  return medir(geometria, ladrilho)
}

// Caixa com a textura medida em metros em todas as faces
export function caixaEmMetros(x, y, z, ladrilho) {
  const geometria = new BoxGeometry(x, y, z)
  const uv = geometria.getAttribute('uv')
  // Ordem das faces: direita, esquerda, cima, baixo, frente e trás
  const faces = [
    [z, y],
    [z, y],
    [x, z],
    [x, z],
    [x, y],
    [x, y],
  ]
  faces.forEach(([largura, altura], face) => {
    for (let i = face * 4; i < face * 4 + 4; i++) {
      uv.setXY(i, uv.getX(i) * largura, uv.getY(i) * altura)
    }
  })
  return medir(geometria, ladrilho)
}

// Arco recortado em lóbulos, com uma ponta no alto, usado no restaurante indiano
export const alturaDoArcoRecortado = (meia) => meia * 1.31

export function pontosRecortados(centro, meia, arranque) {
  return Array.from({ length: 141 }, (_, i) => {
    const angulo = Math.PI - (Math.PI * i) / 140
    const raio = meia * (1 + 0.09 * Math.abs(Math.sin(angulo * 5)))
    const ponta = meia * 0.22 * Math.max(0, 1 - Math.abs(Math.cos(angulo)) * 2.2) ** 1.6
    return [centro + Math.cos(angulo) * raio, arranque + Math.sin(angulo) * raio + ponta]
  })
}

function tracarRecortado(caminho, centro, meia, base, arranque) {
  caminho.moveTo(centro - meia, base)
  pontosRecortados(centro, meia, arranque).forEach(([x, y]) => caminho.lineTo(x, y))
  caminho.lineTo(centro + meia, base)
  return caminho
}

export const formaRecortada = (centro, meia, base, arranque) =>
  tracarRecortado(new Shape(), centro, meia, base, arranque)

export const furoRecortado = (centro, meia, base, arranque) =>
  tracarRecortado(new Path(), centro, meia, base, arranque)

export function molduraRecortada(centro, meia, base, arranque, largura, fechada) {
  const fora = meia + largura
  if (fechada) {
    const forma = formaRecortada(centro, fora, base - largura, arranque)
    forma.holes = [furoRecortado(centro, meia, base, arranque)]
    return forma
  }
  const forma = formaRecortada(centro, fora, base, arranque)
  forma.lineTo(centro + meia, base)
  pontosRecortados(centro, meia, arranque)
    .reverse()
    .forEach(([x, y]) => forma.lineTo(x, y))
  forma.lineTo(centro - meia, base)
  return forma
}

// Parede da frente com uma abertura que chega ao chão e outros vãos recortados
export function paredeComVaos(largura, altura, porta, vaos) {
  const meia = largura / 2
  const forma = new Shape()
  forma.moveTo(-meia, 0)
  porta(forma)
  forma.lineTo(meia, 0)
  forma.lineTo(meia, altura)
  forma.lineTo(-meia, altura)
  forma.holes = vaos
  return forma
}

export function retangulo(esquerda, direita, base, topo, caminho = new Path()) {
  caminho.moveTo(esquerda, base)
  caminho.lineTo(esquerda, topo)
  caminho.lineTo(direita, topo)
  caminho.lineTo(direita, base)
  caminho.lineTo(esquerda, base)
  return caminho
}
