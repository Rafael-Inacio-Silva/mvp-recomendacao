import React, { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { ExtrudeGeometry, Shape, Vector2 } from 'three'
import { totem } from './layout'
import { useImagem } from './pecas'
import { TEMAS } from './temas'
import { useTextura } from './textura'
import { FORMAS } from './totemFormas'

const SERIF = '"Merriweather", Georgia, serif'
const SANS = '"Montserrat Variable", Arial, sans-serif'

const ESPESSURA = 0.16
const LARGURA_DO_CANVAS = 640

// A silhueta da moldura ganha espessura; a frente recebe o próprio desenho
function criarCorpo({ contorno, largura, altura }) {
  const forma = new Shape(contorno.map(([x, y]) => new Vector2(x, y)))
  const geometria = new ExtrudeGeometry(forma, { depth: ESPESSURA, bevelEnabled: false })
  geometria.translate(0, 0, -ESPESSURA / 2)
  // Nas faces, as coordenadas estão em metros e passam a cobrir a imagem inteira
  const posicao = geometria.getAttribute('position')
  const uv = geometria.getAttribute('uv')
  const faces = geometria.groups[0]
  for (let i = faces.start; i < faces.start + faces.count; i++) {
    uv.setXY(i, posicao.getX(i) / largura + 0.5, posicao.getY(i) / altura)
  }
  return geometria
}

// Quebra o texto em linhas que cabem na largura
function emLinhas(ctx, texto, maximo) {
  const linhas = ['']
  for (const palavra of texto.split(' ')) {
    const junto = (linhas.at(-1) + ' ' + palavra).trim()
    if (ctx.measureText(junto).width > maximo && linhas.at(-1)) linhas.push(palavra)
    else linhas[linhas.length - 1] = junto
  }
  return linhas
}

// Tela de descanso: a publicidade, com o título e a chamada escritos por cima
function useTelaDeDescanso(id, tela) {
  const arte = useImagem('/texturas/totens/' + id + '.webp')
  const tema = TEMAS[id]
  const alto = Math.round((LARGURA_DO_CANVAS * tela.altura) / tela.largura)
  return useTextura(
    LARGURA_DO_CANVAS,
    alto,
    (ctx, l, a) => {
      // Preenche a tela inteira; o que sobra é cortado, preservando o alto da imagem
      const imagem = arte.image
      const escala = Math.max(l / imagem.width, a / imagem.height)
      const [w, h] = [imagem.width * escala, imagem.height * escala]
      ctx.drawImage(imagem, (l - w) / 2, (a - h) * 0.4, w, h)
      const sombra = ctx.createLinearGradient(0, 0, 0, a * 0.34)
      sombra.addColorStop(0, '#000b')
      sombra.addColorStop(1, '#0000')
      ctx.fillStyle = sombra
      ctx.fillRect(0, 0, l, a * 0.34)

      ctx.textAlign = 'left'
      ctx.shadowColor = '#000a'
      ctx.shadowBlur = 10
      ctx.fillStyle = '#ffffff'
      const tamanho = id === 'shopping' ? 54 : 70
      ctx.font = '700 ' + tamanho + 'px ' + SANS
      const linhas = emLinhas(ctx, tema.destaque.toUpperCase(), l - 80)
      linhas.forEach((linha, i) => ctx.fillText(linha, 42, tamanho + 22 + i * tamanho * 1.02))
      const fim = tamanho + 22 + (linhas.length - 1) * tamanho * 1.02
      ctx.fillStyle = tema.realce
      ctx.fillRect(44, fim + 20, 190, 6)
      ctx.font = '600 36px ' + SERIF
      ctx.fillText(tema.chamada, 44, fim + 68)
      ctx.shadowBlur = 0

      ctx.fillStyle = '#fffcf6'
      ctx.beginPath()
      ctx.roundRect(l / 2 - 210, a - 112, 420, 80, 40)
      ctx.fill()
      ctx.textAlign = 'center'
      ctx.fillStyle = tema.escuro
      ctx.font = '700 34px ' + SANS
      ctx.fillText('Toque para escolher', l / 2, a - 60)
    },
    id + ':' + alto,
  )
}

// Nome na faixa superior do totem do shopping
function Faixa({ faixa }) {
  const textura = useTextura(
    1024,
    Math.round((1024 * faixa.altura) / faixa.largura),
    (ctx, l, a) => {
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = '#fff3d6'
      ctx.font = Math.round(a * 0.72) + 'px ' + SERIF
      ctx.fillText('Shopping', l / 2, a / 2, l - 40)
    },
    'faixa',
  )
  return (
    <mesh position={[0, faixa.y, ESPESSURA / 2 + 0.004]}>
      <planeGeometry args={[faixa.largura, faixa.altura]} />
      <meshBasicMaterial map={textura} transparent toneMapped={false} />
    </mesh>
  )
}

export default function Totem({ fachada }) {
  const { x, z, giro } = totem(fachada)
  const forma = FORMAS[fachada.id]
  const { tela } = forma
  const descanso = useTelaDeDescanso(fachada.id, tela)
  const moldura = useImagem('/texturas/totens/' + fachada.id + '-moldura.webp')
  const corpo = useMemo(() => criarCorpo(forma), [forma])
  useEffect(() => () => corpo.dispose(), [corpo])
  const anel = useRef(null)
  const parado = useMemo(() => matchMedia('(prefers-reduced-motion: reduce)').matches, [])

  // O anel no chão pulsa para mostrar que dá para usar
  useFrame(({ clock }) => {
    if (!parado) anel.current.material.opacity = 0.35 + Math.sin(clock.elapsedTime * 2.4) * 0.2
  })

  return (
    <group position={[x, 0, z]} rotation={[0, giro, 0]}>
      <mesh geometry={corpo} castShadow receiveShadow>
        {/* A luz própria mantém o desenho visível quando o totem fica contra o sol */}
        <meshStandardMaterial
          attach="material-0"
          map={moldura}
          emissive="#ffffff"
          emissiveMap={moldura}
          emissiveIntensity={0.22}
          metalness={0.1}
          roughness={0.6}
        />
        <meshStandardMaterial
          attach="material-1"
          color={TEMAS[fachada.id].lateral}
          metalness={0.2}
          roughness={0.55}
        />
      </mesh>
      <mesh position={[tela.x, tela.y, ESPESSURA / 2 + 0.005]}>
        <planeGeometry args={[tela.largura, tela.altura]} />
        <meshBasicMaterial map={descanso} toneMapped={false} />
      </mesh>
      {forma.faixa && <Faixa faixa={forma.faixa} />}
      <mesh ref={anel} position={[0, 0.03, 0.75]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.34, 0.42, 40]} />
        <meshBasicMaterial color="#fff0c4" transparent opacity={0.4} depthWrite={false} />
      </mesh>
    </group>
  )
}
