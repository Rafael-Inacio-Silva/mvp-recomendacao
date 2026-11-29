import React from 'react'
import { useImagemOpcional, useTextura } from './textura'

const SERIF = '"Merriweather", Georgia, serif'
const SANS = '"Montserrat Variable", Arial, sans-serif'

// Arte própria de cada loja, em public/praca/placas/ (1600 x 400); é opcional
const ARQUIVOS = {
  mexicano: 'sabor-na-mesa',
  indiano: 'casa-masala',
  shopping: 'shopping',
  clube: 'clube-foodville',
}

// Letreiro preso à parede; enquanto não houver imagem, mostra o nome desenhado no código
export default function Letreiro({ fachada, posicao }) {
  const imagem = useImagemOpcional('/praca/placas/' + ARQUIVOS[fachada.id] + '.png')
  const desenho = useTextura(
    1024,
    256,
    (ctx, l, a) => {
      ctx.fillStyle = fachada.cores.faixa
      ctx.fillRect(0, 0, l, a)
      ctx.strokeStyle = fachada.cores.detalhe
      ctx.lineWidth = 14
      ctx.strokeRect(18, 18, l - 36, a - 36)
      ctx.textAlign = 'center'
      ctx.fillStyle = fachada.cores.detalhe
      ctx.font = '600 112px ' + SERIF
      ctx.fillText(fachada.nome, l / 2, 142, l - 110)
      ctx.font = '600 46px ' + SANS
      ctx.fillText(fachada.subtitulo, l / 2, 208, l - 110)
    },
    fachada.id,
  )
  return (
    <mesh position={posicao}>
      <planeGeometry args={[5.2, 1.3]} />
      <meshBasicMaterial
        key={imagem ? 'imagem' : 'desenho'}
        map={imagem || desenho}
        transparent
        toneMapped={false}
      />
    </mesh>
  )
}
