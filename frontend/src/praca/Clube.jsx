import React, { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { CubicBezierCurve3, DoubleSide, Shape, ShapeGeometry, Vector3 } from 'three'
import {
  caixaEmMetros,
  formaEmArco,
  furoEmArco,
  molduraEmArco,
  paredeComVaos,
  placaExtrudada,
} from './alvenaria'
import { FACHADA } from './layout'
import Letreiro from './Letreiro'
import { Arandela } from './MexicanoEnfeites'
import CupomGirando from './CupomGirando'
import {
  Arbusto,
  Caixa,
  Casca,
  FRENTE,
  FUNDO,
  PAREDE,
  PortaAberta,
  Sala,
  useDescarte,
  useImagem,
  useReflexoDoCeu,
  Vidro,
} from './pecas'
import { useTextura } from './textura'
import { useTexturaRepetida } from './texturas'

const { largura: LARGURA, altura: ALTURA } = FACHADA
const PORTA = { meia: 1.25, arranque: 2.35 }
const VITRINE = { centros: [-4.05, 4.05], meia: 1.45, base: 0.75, arranque: 2.25 }
// Os lambris aparecem uma vez na altura da parede
const LAMBRIS = [ALTURA, ALTURA]
const VERDE = '#163d27'
const VERDE_ESCURO = '#0f2d1d'
const OURO = { color: '#d4ac4e', metalness: 0.55, roughness: 0.35, emissive: '#4a380c' }

function Ouro({ children, ...props }) {
  return (
    <mesh castShadow {...props}>
      {children}
      <meshStandardMaterial {...OURO} />
    </mesh>
  )
}

function Filete({ posicao, tamanho }) {
  return (
    <Ouro position={posicao}>
      <boxGeometry args={tamanho} />
    </Ouro>
  )
}

// Cupom pendurado por um fio, balançando devagar
function CupomPendurado({ textura, posicao, escala, fase, parado }) {
  const grupo = useRef(null)
  useFrame(({ clock }) => {
    if (parado) return
    grupo.current.rotation.z = Math.sin(clock.elapsedTime * 1.1 + fase) * 0.07
    grupo.current.rotation.y = Math.sin(clock.elapsedTime * 0.7 + fase) * 0.35
  })
  const fio = 3.6 - posicao[1]
  return (
    <group position={[posicao[0], 3.6, posicao[2]]} ref={grupo}>
      <mesh position={[0, -fio / 2, 0]}>
        <cylinderGeometry args={[0.006, 0.006, fio, 4]} />
        <meshBasicMaterial color="#d4ac4e" />
      </mesh>
      <mesh position={[0, -fio, 0]} scale={escala}>
        <planeGeometry args={[1, 0.5]} />
        <meshBasicMaterial map={textura} alphaTest={0.5} side={DoubleSide} toneMapped={false} />
      </mesh>
    </group>
  )
}

function Presente({ posicao, tamanho, cor }) {
  const [l, a, p] = tamanho
  return (
    <group position={[posicao[0], posicao[1] + a / 2, posicao[2]]}>
      <Caixa posicao={[0, 0, 0]} tamanho={tamanho} cor={cor} brilho={0.2} />
      <Filete posicao={[0, 0, 0]} tamanho={[l * 0.14, a + 0.02, p + 0.02]} />
      <Filete posicao={[0, 0, 0]} tamanho={[l + 0.02, a * 0.14, p + 0.02]} />
      {[-1, 1].map((lado) => (
        <Ouro key={lado} position={[lado * 0.07, a / 2 + 0.05, 0]} rotation={[0, 0, lado * 0.7]}>
          <torusGeometry args={[0.06, 0.018, 8, 18]} />
        </Ouro>
      ))}
    </group>
  )
}

function Vitrine({ x, geometrias, reflexo, cupom, parado }) {
  const apice = VITRINE.arranque + VITRINE.meia
  return (
    <group position={[x, 0, 0]}>
      <Ouro geometry={geometrias.molduraDaVitrine} position={[0, 0, FRENTE - 0.02]} />
      <Vidro reflexo={reflexo} geometria={geometrias.vidro} posicao={[0, 0, FRENTE - 0.18]} />
      <Filete
        posicao={[0, (VITRINE.base + apice) / 2, FRENTE - 0.15]}
        tamanho={[0.04, apice - VITRINE.base, 0.04]}
      />
      <Filete
        posicao={[0, VITRINE.arranque, FRENTE - 0.15]}
        tamanho={[VITRINE.meia * 2, 0.05, 0.04]}
      />
      {/* Mostruário com presentes e cupons */}
      <Caixa
        posicao={[0, VITRINE.base - 0.05, 0.62]}
        tamanho={[VITRINE.meia * 2 + 0.1, 0.14, 0.9]}
        cor="#5a3418"
        brilho={0.15}
      />
      <Presente posicao={[-0.95, 0.77, 0.75]} tamanho={[0.5, 0.42, 0.4]} cor="#8c1f2c" />
      <Presente posicao={[-0.45, 0.77, 0.9]} tamanho={[0.34, 0.26, 0.3]} cor="#1d5c38" />
      <Presente posicao={[0.9, 0.77, 0.75]} tamanho={[0.46, 0.55, 0.38]} cor="#1d5c38" />
      <Presente posicao={[0.42, 0.77, 0.9]} tamanho={[0.32, 0.28, 0.3]} cor="#8c1f2c" />
      {[
        [-0.66, 2.45, 0.85, 0],
        [0.64, 2.75, 0.9, 1.7],
        [0.05, 1.75, 0.95, 3.1],
      ].map(([dx, y, escala, fase]) => (
        <CupomPendurado
          key={fase}
          textura={cupom}
          posicao={[dx, y, 0.82]}
          escala={escala}
          fase={fase + x}
          parado={parado}
        />
      ))}
      <Caixa
        posicao={[0, VITRINE.base - 0.22, FRENTE + 0.1]}
        tamanho={[VITRINE.meia * 2 + 0.45, 0.12, 0.24]}
        cor={VERDE_ESCURO}
      />
    </group>
  )
}

// Emblema da marca fictícia: um garfo entre dois ramos
function Emblema({ posicao }) {
  const textura = useTextura(
    256,
    256,
    (ctx) => {
      ctx.fillStyle = '#163d27'
      ctx.fillRect(0, 0, 256, 256)
      ctx.strokeStyle = ctx.fillStyle = '#e9c46a'
      ctx.lineCap = 'round'
      ctx.lineWidth = 11
      ctx.beginPath()
      for (const x of [108, 128, 148]) {
        ctx.moveTo(x, 55)
        ctx.lineTo(x, 100)
      }
      ctx.moveTo(108, 100)
      ctx.quadraticCurveTo(128, 132, 148, 100)
      ctx.moveTo(128, 118)
      ctx.lineTo(128, 198)
      ctx.stroke()
      for (const lado of [-1, 1]) {
        for (let i = 0; i < 5; i++) {
          const angulo = 0.35 + i * 0.42
          ctx.beginPath()
          ctx.ellipse(
            128 + lado * Math.sin(angulo) * 84,
            128 + Math.cos(angulo) * 76,
            19,
            8,
            lado * (0.5 - angulo),
            0,
            Math.PI * 2,
          )
          ctx.fill()
        }
      }
    },
    'emblema',
  )
  return (
    <group position={posicao}>
      <mesh>
        <circleGeometry args={[0.55, 48]} />
        <meshBasicMaterial map={textura} toneMapped={false} />
      </mesh>
      <Ouro>
        <torusGeometry args={[0.57, 0.065, 10, 56]} />
      </Ouro>
    </group>
  )
}

const ARCO_DO_ALTO = new CubicBezierCurve3(
  new Vector3(-2.2, 0, 0),
  new Vector3(-1.5, 1.95, 0),
  new Vector3(1.5, 1.95, 0),
  new Vector3(2.2, 0, 0),
)

// Cobertura inclinada, frontão com o emblema e remates dourados
function Cobertura({ geometrias, parede }) {
  const base = ALTURA + 0.12
  const alto = 1.05
  const recuo = 1.35
  const comprimento = Math.hypot(alto, recuo)
  const giro = -Math.atan2(recuo, alto)
  return (
    <>
      <Caixa
        posicao={[0, ALTURA + 0.03, FRENTE + 0.05]}
        tamanho={[LARGURA + 0.45, 0.2, 0.34]}
        cor={VERDE_ESCURO}
      />
      <Filete posicao={[0, ALTURA - 0.1, FRENTE + 0.13]} tamanho={[LARGURA + 0.3, 0.07, 0.1]} />
      <group position={[0, base + alto / 2, FRENTE - recuo / 2 + 0.1]} rotation={[giro, 0, 0]}>
        <mesh castShadow>
          <boxGeometry args={[LARGURA + 0.1, comprimento, 0.12]} />
          <meshStandardMaterial color="#27483a" roughness={0.6} metalness={0.25} />
        </mesh>
        {Array.from({ length: 27 }, (_, i) => (
          <Caixa
            key={i}
            posicao={[-6.5 + i * 0.5, 0, 0.08]}
            tamanho={[0.05, comprimento, 0.06]}
            cor="#1b362a"
          />
        ))}
      </group>
      <Filete
        posicao={[0, base + alto + 0.05, FRENTE - recuo + 0.1]}
        tamanho={[LARGURA + 0.2, 0.09, 0.2]}
      />
      {[-6.4, -3.2, 3.2, 6.4].map((x) => (
        <group key={x} position={[x, base + alto + 0.18, FRENTE - recuo + 0.1]}>
          <Ouro>
            <sphereGeometry args={[0.13, 16, 12]} />
          </Ouro>
          <Ouro position={[0, 0.23, 0]}>
            <coneGeometry args={[0.05, 0.28, 10]} />
          </Ouro>
        </group>
      ))}
      <group position={[0, base, FRENTE + 0.12]}>
        <mesh geometry={geometrias.frontao} castShadow>
          {parede}
        </mesh>
        <Ouro position={[0, 0, 0.2]}>
          <tubeGeometry args={[ARCO_DO_ALTO, 80, 0.08, 10]} />
        </Ouro>
        <Emblema posicao={[0, 0.74, 0.24]} />
      </group>
    </>
  )
}

export default function Clube({ fachada, placa }) {
  const geometrias = useMemo(() => {
    const { meia, arranque } = PORTA
    const frente = paredeComVaos(
      LARGURA,
      ALTURA,
      (forma) => {
        forma.lineTo(-meia, 0)
        forma.lineTo(-meia, arranque)
        forma.absarc(0, arranque, meia, Math.PI, 0, true)
        forma.lineTo(meia, 0)
      },
      VITRINE.centros.map((x) => furoEmArco(x, VITRINE.meia, VITRINE.base, VITRINE.arranque)),
    )
    const frontao = new Shape()
    const pontos = ARCO_DO_ALTO.getPoints(60)
    pontos.forEach((p, i) => (i ? frontao.lineTo(p.x, p.y) : frontao.moveTo(p.x, p.y)))
    return {
      frente: placaExtrudada(frente, PAREDE, LAMBRIS),
      lado: caixaEmMetros(PAREDE, ALTURA, FRENTE - PAREDE - FUNDO, LAMBRIS),
      costas: caixaEmMetros(LARGURA, ALTURA, 0.2, LAMBRIS),
      frontao: placaExtrudada(frontao, 0.18, LAMBRIS),
      arcoDaPorta: placaExtrudada(molduraEmArco(0, meia, 0, arranque, 0.15, false), 0.12, [1, 1]),
      molduraDaVitrine: placaExtrudada(
        molduraEmArco(0, VITRINE.meia, VITRINE.base, VITRINE.arranque, 0.1, true),
        0.12,
        [1, 1],
      ),
      vidro: new ShapeGeometry(formaEmArco(0, VITRINE.meia, VITRINE.base, VITRINE.arranque), 28),
    }
  }, [])
  useDescarte(geometrias)
  const lambris = useTexturaRepetida('clube/parede', 1)
  const porta = useTexturaRepetida('clube/porta', 1)
  const cupom = useImagem('/texturas/clube/cupom.webp')
  const reflexo = useReflexoDoCeu()
  const parado = useMemo(() => matchMedia('(prefers-reduced-motion: reduce)').matches, [])
  const parede = <meshStandardMaterial {...lambris} color="#ffffff" roughness={0.6} />

  return (
    <>
      <mesh
        geometry={geometrias.frente}
        position={[0, 0, FRENTE - PAREDE]}
        castShadow
        receiveShadow
      >
        {parede}
      </mesh>
      <Casca lado={geometrias.lado} costas={geometrias.costas} altura={ALTURA}>
        {parede}
      </Casca>
      <Sala
        imagem="/texturas/clube/interior.webp"
        largura={LARGURA - PAREDE * 2}
        forro={4.1}
        piso="#5a361c"
        teto="#2f2418"
      />
      <Cobertura geometrias={geometrias} parede={parede} />

      <Ouro geometry={geometrias.arcoDaPorta} position={[0, 0, FRENTE - 0.02]} />
      <Filete
        posicao={[0, PORTA.arranque + 0.06, FRENTE - 0.2]}
        tamanho={[PORTA.meia * 2, 0.1, 0.12]}
      />
      <PortaAberta textura={porta} meia={PORTA.meia} altura={PORTA.arranque} cor={VERDE} />
      <Caixa posicao={[0, 0.06, FRENTE + 0.45]} tamanho={[3.2, 0.12, 0.9]} cor="#c9bfa6" />

      {VITRINE.centros.map((x) => (
        <Vitrine
          key={x}
          x={x}
          geometrias={geometrias}
          reflexo={reflexo}
          cupom={cupom}
          parado={parado}
        />
      ))}

      {[-6.42, -2.05, 2.05, 6.42].map((x) => (
        <Filete key={x} posicao={[x, 2.65, FRENTE + 0.03]} tamanho={[0.05, 4.9, 0.05]} />
      ))}
      {[-2.15, 2.15].map((x) => (
        <group key={x}>
          <Arandela posicao={[x, 2.8, FRENTE + 0.24]} />
          <Arbusto posicao={[x, 0, FRENTE + 0.28]} vaso="#14301f" />
        </group>
      ))}
      {[-6.05, 6.05].map((x) => (
        <Arbusto key={x} posicao={[x, 0, FRENTE + 0.28]} vaso="#14301f" escala={0.9} />
      ))}

      <Letreiro fachada={fachada} posicao={[0, 4.55, FRENTE + 0.08]} />
      <CupomGirando
        imagem={cupom}
        destaque={placa.destaque}
        selo={placa.selo}
        posicao={[0, 8.75, FRENTE + 0.25]}
        fase={fachada.giro}
      />
    </>
  )
}
