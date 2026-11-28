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
