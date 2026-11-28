import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import {
  Color,
  DoubleSide,
  NoColorSpace,
  Object3D,
  RepeatWrapping,
  Shape,
  ShapeGeometry,
  Vector2,
} from 'three'
import {
  caixaEmMetros,
  formaRecortada,
  furoRecortado,
  molduraRecortada,
  paredeComVaos,
  placaExtrudada,
  pontosRecortados,
} from './alvenaria'
import { FACHADA } from './layout'
import Letreiro from './Letreiro'
import Moeda from './Moeda'
import {
  Caixa,
  Casca,
  FRENTE,
  FUNDO,
  PAREDE,
  PortaAberta,
  Sala,
  useCopia,
  useDescarte,
  useImagem,
  useReflexoDoCeu,
  Vidro,
} from './pecas'
import { useTexturaRepetida } from './texturas'

const { largura: LARGURA, altura: ALTURA } = FACHADA
const PORTA = { meia: 1.2, arranque: 2.15 }
const JANELA = { centros: [-4.05, 4.05], meia: 1.15, base: 0.9, arranque: 2.15 }
// Tamanho, em metros, coberto por cada imagem
const ARENITO = [2.5, 2.5]
const CREME = '#f6d9bd'
const VINHO = '#7a2433'
const TECA = '#4a2616'
const LATAO = { color: '#c9962f', metalness: 0.55, roughness: 0.35, emissive: '#4a3208' }

const sorteio = (n) => {
  const valor = Math.sin(n * 41.9) * 43758.5453
  return valor - Math.floor(valor)
}

const perfil = (pontos) => pontos.map(([r, y]) => new Vector2(r, y))
const CUPULA = perfil([
  [1.12, 0],
  [1.3, 0.22],
  [1.34, 0.48],
  [1.2, 0.78],
  [0.88, 1.03],
  [0.48, 1.24],
  [0.2, 1.42],
  [0.07, 1.62],
  [0, 1.64],
])
const JARRO = perfil([
  [0, 0],
  [0.17, 0],
  [0.12, 0.07],
  [0.23, 0.22],
  [0.2, 0.36],
  [0.09, 0.44],
  [0.17, 0.52],
  [0, 0.52],
])

function Latao({ children, ...props }) {
  return (
    <mesh castShadow {...props}>
      {children}
      <meshStandardMaterial {...LATAO} />
    </mesh>
  )
}

// Cúpula em formato de cebola com o remate de latão
function Cupula({ posicao, escala, reboco }) {
  return (
    <group position={posicao} scale={escala}>
      <mesh castShadow receiveShadow>
        <latheGeometry args={[CUPULA, 40]} />
        <meshStandardMaterial {...reboco} color="#fbe8d6" roughness={0.7} side={DoubleSide} />
      </mesh>
      <mesh position={[0, 0.03, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.15, 0.07, 8, 48]} />
        <meshStandardMaterial color={VINHO} />
      </mesh>
      <Latao position={[0, 1.72, 0]}>
        <sphereGeometry args={[0.13, 16, 12]} />
      </Latao>
      <Latao position={[0, 1.9, 0]}>
        <sphereGeometry args={[0.08, 14, 10]} />
      </Latao>
      <Latao position={[0, 2.1, 0]}>
        <coneGeometry args={[0.045, 0.3, 10]} />
      </Latao>
    </group>
  )
}

// Quiosque de quatro colunas com cúpula, nos cantos do telhado
function Chhatri({ x, reboco }) {
  const pedra = <meshStandardMaterial {...reboco} color="#f3d4ba" roughness={0.8} />
  return (
    <group position={[x, ALTURA + 0.55, 0.95]}>
      <mesh position={[0, -0.13, 0]} castShadow>
        <boxGeometry args={[1.55, 0.46, 1.35]} />
        {pedra}
      </mesh>
      <mesh position={[0, 0.12, 0]} castShadow>
        <boxGeometry args={[1.7, 0.16, 1.5]} />
        {pedra}
      </mesh>
      {[-0.62, 0.62].flatMap((dx) =>
        [-0.52, 0.52].map((dz) => (
          <mesh key={dx + ',' + dz} position={[dx, 0.68, dz]} castShadow>
            <cylinderGeometry args={[0.075, 0.095, 0.98, 10]} />
            {pedra}
          </mesh>
        )),
      )}
      <mesh position={[0, 1.23, 0]} castShadow>
        <boxGeometry args={[1.85, 0.14, 1.65]} />
        {pedra}
      </mesh>
      <Cupula posicao={[0, 1.3, 0]} escala={0.55} reboco={reboco} />
    </group>
  )
}

// Fiada de pontas em arco no alto da parede
function Ameias({ reboco }) {
  const geometria = useMemo(() => {
    const forma = new Shape()
    forma.moveTo(-0.19, 0)
    forma.lineTo(-0.19, 0.2)
    forma.quadraticCurveTo(-0.17, 0.36, 0, 0.48)
    forma.quadraticCurveTo(0.17, 0.36, 0.19, 0.2)
    forma.lineTo(0.19, 0)
    return placaExtrudada(forma, 0.18, ARENITO)
  }, [])
  const posicoes = Array.from({ length: 29 }, (_, i) => -6.3 + i * 0.45).filter(
    (x) => Math.abs(x) > 1.6 && Math.abs(Math.abs(x) - 5.3) > 1.05,
  )
  return posicoes.map((x) => (
    <mesh key={x} geometry={geometria} position={[x, ALTURA + 0.27, FRENTE]} castShadow>
      <meshStandardMaterial {...reboco} color={CREME} />
    </mesh>
  ))
}

// Guirlandas de cravos: cada trecho liga dois pontos, com ou sem barriga
const TRECHOS = [
  [-6.4, 5.02, -4.55, 5.02, 0.42],
  [-4.55, 5.02, -2.75, 5.02, 0.42],
  [2.75, 5.02, 4.55, 5.02, 0.42],
  [4.55, 5.02, 6.4, 5.02, 0.42],
  ...[-6.4, -4.55, -2.75, 2.75, 4.55, 6.4].map((x) => [x, 5.02, x, 4.45, 0]),
  [-1.78, 3.05, -1.78, 1.55, 0],
  [1.78, 3.05, 1.78, 1.55, 0],
]
const FLORES = TRECHOS.flatMap(([x0, y0, x1, y1, barriga]) => {
  const quantas = Math.ceil(Math.hypot(x1 - x0, y1 - y0 || barriga * 2) / 0.085)
  return Array.from({ length: quantas + 1 }, (_, i) => {
    const t = i / quantas
    return [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - Math.sin(t * Math.PI) * barriga]
  })
})

function Guirlandas() {
  const malha = useRef(null)
  useLayoutEffect(() => {
    const apoio = new Object3D()
    const cor = new Color()
    FLORES.forEach(([x, y], i) => {
      apoio.position.set(x, y, FRENTE + 0.3)
      apoio.rotation.set(sorteio(i) * 3, sorteio(i + 0.5) * 3, 0)
      apoio.scale.setScalar(0.8 + sorteio(i + 0.7) * 0.4)
      apoio.updateMatrix()
      malha.current.setMatrixAt(i, apoio.matrix)
      malha.current.setColorAt(i, cor.set(i % 5 < 3 ? '#f28a0f' : '#f7c21a'))
    })
    malha.current.instanceMatrix.needsUpdate = true
    malha.current.instanceColor.needsUpdate = true
    malha.current.computeBoundingSphere()
  }, [])
  return (
    <instancedMesh ref={malha} args={[undefined, undefined, FLORES.length]}>
      <icosahedronGeometry args={[0.062, 1]} />
      <meshLambertMaterial flatShading />
    </instancedMesh>
  )
}

// Jarro de latão com cravos
function Jarro({ posicao, escala = 1 }) {
  return (
    <group position={posicao} scale={escala}>
      <Latao>
        <latheGeometry args={[JARRO, 24]} />
      </Latao>
      {Array.from({ length: 16 }, (_, i) => (
        <mesh
          key={i}
          position={[
            (sorteio(i) - 0.5) * 0.3,
            0.55 + sorteio(i + 0.2) * 0.16,
            (sorteio(i + 0.4) - 0.5) * 0.22,
          ]}
        >
          <icosahedronGeometry args={[0.07, 1]} />
          <meshLambertMaterial color={i % 3 ? '#f28a0f' : '#d9302c'} flatShading />
        </mesh>
      ))}
    </group>
  )
}

function Lamparina({ posicao }) {
  return (
    <group position={posicao}>
      <Latao position={[0, 0.4, 0]}>
        <cylinderGeometry args={[0.012, 0.012, 0.45, 6]} />
      </Latao>
      <Latao position={[0, 0.19, 0]}>
        <coneGeometry args={[0.16, 0.14, 8]} />
      </Latao>
      <mesh scale={[1, 1.25, 1]}>
        <octahedronGeometry args={[0.14, 1]} />
        <meshStandardMaterial color="#ffd58a" emissive="#ff9d2e" emissiveIntensity={1.3} />
      </mesh>
      <mesh scale={[1, 1.25, 1]}>
        <octahedronGeometry args={[0.147, 1]} />
        <meshStandardMaterial {...LATAO} wireframe />
      </mesh>
      <Latao position={[0, -0.22, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.06, 0.12, 8]} />
      </Latao>
    </group>
  )
}

function useGeometrias() {
  const geometrias = useMemo(() => {
    const { meia, arranque } = PORTA
    const frente = paredeComVaos(
      LARGURA,
      ALTURA,
      (forma) => {
        forma.lineTo(-meia, 0)
        pontosRecortados(0, meia, arranque).forEach(([x, y]) => forma.lineTo(x, y))
        forma.lineTo(meia, 0)
      },
      JANELA.centros.map((x) => furoRecortado(x, JANELA.meia, JANELA.base, JANELA.arranque)),
    )
    return {
      frente: placaExtrudada(frente, PAREDE, ARENITO),
      lado: caixaEmMetros(PAREDE, ALTURA, FRENTE - PAREDE - FUNDO, ARENITO),
      costas: caixaEmMetros(LARGURA, ALTURA, 0.2, ARENITO),
      arcoDaPorta: placaExtrudada(
        molduraRecortada(0, meia, 0, arranque, 0.19, false),
        0.12,
        [1.5, 0.5],
      ),
      molduraDaJanela: placaExtrudada(
        molduraRecortada(0, JANELA.meia, JANELA.base, JANELA.arranque, 0.16, true),
        0.12,
        [1.5, 0.5],
      ),
      vidro: new ShapeGeometry(formaRecortada(0, JANELA.meia, JANELA.base, JANELA.arranque), 20),
      // Parte de cima da janela, fechada pela treliça
      bandeira: new ShapeGeometry(
        formaRecortada(0, JANELA.meia, JANELA.arranque, JANELA.arranque),
        20,
      ),
    }
  }, [])
  useDescarte(geometrias)
  return geometrias
}

function Trelica({ recorte, reboco, repeticao, children, ...props }) {
  const mapa = useMemo(() => {
    const copia = recorte.clone()
    copia.colorSpace = NoColorSpace
    copia.wrapS = copia.wrapT = RepeatWrapping
    copia.repeat.set(...repeticao)
    copia.needsUpdate = true
    return copia
  }, [recorte, repeticao])
  useEffect(() => () => mapa.dispose(), [mapa])
  return (
    <mesh {...props}>
      {children}
      <meshStandardMaterial
        map={reboco.map}
        color={CREME}
        emissive="#5a2f1c"
        emissiveIntensity={0.25}
        alphaMap={mapa}
        alphaTest={0.5}
        side={DoubleSide}
      />
    </mesh>
  )
}

const NA_BANDEIRA = [0.95, 0.95]
const NO_PAINEL = [0.75, 2.5]

function Janela({ x, geometrias, reflexo, recorte, reboco, friso }) {
  return (
    <group position={[x, 0, 0]}>
      <mesh geometry={geometrias.molduraDaJanela} position={[0, 0, FRENTE - 0.02]} castShadow>
        <meshStandardMaterial {...friso} color="#fff0e2" />
      </mesh>
      <Vidro reflexo={reflexo} geometria={geometrias.vidro} posicao={[0, 0, FRENTE - 0.22]} />
      <Trelica
        recorte={recorte}
        reboco={reboco}
        repeticao={NA_BANDEIRA}
        geometry={geometrias.bandeira}
        position={[0, 0, FRENTE - 0.17]}
      />
      {[-0.4, 0.4].map((dx) => (
        <Caixa
          key={dx}
          posicao={[dx, (JANELA.base + JANELA.arranque) / 2, FRENTE - 0.18]}
          tamanho={[0.06, JANELA.arranque - JANELA.base, 0.05]}
          cor={TECA}
        />
      ))}
      <Caixa
        posicao={[0, JANELA.arranque, FRENTE - 0.15]}
        tamanho={[JANELA.meia * 2, 0.11, 0.08]}
        cor={TECA}
      />
      <Caixa
        posicao={[0, JANELA.base - 0.18, FRENTE + 0.14]}
        tamanho={[JANELA.meia * 2 + 0.45, 0.13, 0.32]}
        cor={CREME}
      />
      {[-0.7, 0.7].map((dx) => (
        <Jarro key={dx} posicao={[dx, JANELA.base - 0.12, FRENTE + 0.15]} escala={0.5} />
      ))}
    </group>
  )
}

// Mesa baixa com almofadas perto de cada janela
function Salinha({ x }) {
  return (
    <group position={[x, 0.2, 0.15]}>
      <mesh position={[0, 0.7, 0]}>
        <cylinderGeometry args={[0.55, 0.55, 0.07, 8]} />
        <meshStandardMaterial color="#8a4a22" emissive="#8a4a22" emissiveIntensity={0.2} />
      </mesh>
      <mesh position={[0, 0.34, 0]}>
        <cylinderGeometry args={[0.28, 0.36, 0.68, 8]} />
        <meshStandardMaterial color={TECA} />
      </mesh>
      <Latao position={[0, 0.8, 0]}>
        <sphereGeometry args={[0.12, 14, 10]} />
      </Latao>
      {[
        [-0.82, '#b3202e'],
        [0.82, '#1f7a74'],
      ].map(([dx, cor]) => (
        <group key={dx} position={[dx, 0, 0]}>
          <mesh position={[0, 0.5, 0]} scale={[1, 0.55, 1]}>
            <sphereGeometry args={[0.3, 18, 12]} />
            <meshStandardMaterial color={cor} emissive={cor} emissiveIntensity={0.2} />
          </mesh>
          <Caixa posicao={[0, 0.17, 0]} tamanho={[0.44, 0.34, 0.44]} cor={TECA} />
        </group>
      ))}
    </group>
  )
}

export default function Indiano({ fachada, placa }) {
  const geometrias = useGeometrias()
  const reboco = useTexturaRepetida('indiano/parede', 1)
  const entalhe = useTexturaRepetida('indiano/friso', 1)
  const porta = useTexturaRepetida('indiano/porta', 1)
  const recorte = useImagem('/texturas/indiano/trelica.webp')
  const reflexo = useReflexoDoCeu()
  const cornija = useCopia(entalhe, [9, 1])
  const barrado = useCopia(entalhe, [3.4, 1])
  const larguraDoBarrado = LARGURA / 2 - PORTA.meia - 0.32
  // A frente fica contra o sol; a própria textura ilumina um pouco a pedra
  const parede = (
    <meshStandardMaterial
      {...reboco}
      color="#f7e6d8"
      emissive="#ffffff"
      emissiveMap={reboco.map}
      emissiveIntensity={0.22}
      roughness={0.88}
    />
  )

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
        imagem="/texturas/indiano/interior.webp"
        largura={LARGURA - PAREDE * 2}
        forro={4.1}
        piso="#7a2d25"
        teto="#6b3420"
      />
      {JANELA.centros.map((x) => (
        <Salinha key={x} x={x} />
      ))}
      {[-4.05, 0, 4.05].map((x) => (
        <Lamparina key={x} posicao={[x, 3.3, -0.3]} />
      ))}

      {/* Telhado plano, cornija entalhada, ameias, cúpula e quiosques */}
      <Caixa
        posicao={[0, ALTURA + 0.07, (FRENTE + FUNDO) / 2]}
        tamanho={[LARGURA + 0.2, 0.14, FRENTE - FUNDO]}
        cor="#c97f5c"
      />
      <Caixa
        posicao={[0, ALTURA - 0.02, FRENTE + 0.06]}
        tamanho={[LARGURA + 0.3, 0.52, 0.22]}
        cor="#e4ad8c"
      />
      <mesh position={[0, ALTURA - 0.02, FRENTE + 0.175]}>
        <planeGeometry args={[LARGURA + 0.3, 0.52]} />
        <meshStandardMaterial {...cornija} roughness={0.85} />
      </mesh>
      <Caixa
        posicao={[0, ALTURA + 0.29, FRENTE + 0.09]}
        tamanho={[LARGURA + 0.5, 0.1, 0.34]}
        cor={VINHO}
      />
      <Ameias reboco={reboco} />
      <mesh position={[0, ALTURA + 0.62, 0.6]} castShadow>
        <cylinderGeometry args={[1.22, 1.28, 1, 8, 1, false, Math.PI / 8]} />
        <meshStandardMaterial {...reboco} color="#e9b493" flatShading />
      </mesh>
      <Cupula posicao={[0, ALTURA + 1.12, 0.6]} escala={1} reboco={reboco} />
      {[-5.3, 5.3].map((x) => (
        <Chhatri key={x} x={x} reboco={reboco} />
      ))}

      {/* Barrado entalhado ao pé da parede */}
      {[-1, 1].map((lado) => (
        <group key={lado}>
          <mesh
            position={[lado * (PORTA.meia + 0.32 + larguraDoBarrado / 2), 0.28, FRENTE + 0.035]}
          >
            <planeGeometry args={[larguraDoBarrado, 0.52]} />
            <meshStandardMaterial {...barrado} roughness={0.85} />
          </mesh>
          <Caixa
            posicao={[lado * (PORTA.meia + 0.32 + larguraDoBarrado / 2), 0.59, FRENTE + 0.05]}
            tamanho={[larguraDoBarrado, 0.09, 0.12]}
            cor={VINHO}
          />
        </group>
      ))}

      <mesh geometry={geometrias.arcoDaPorta} position={[0, 0, FRENTE - 0.02]} castShadow>
        <meshStandardMaterial {...entalhe} color="#fff0e2" />
      </mesh>
      <Caixa
        posicao={[0, PORTA.arranque + 0.07, FRENTE - 0.2]}
        tamanho={[PORTA.meia * 2.1, 0.16, 0.16]}
        cor={TECA}
      />
      <Trelica
        recorte={recorte}
        reboco={reboco}
        repeticao={NA_BANDEIRA}
        position={[0, 0, FRENTE - 0.2]}
      >
        <shapeGeometry
          args={[formaRecortada(0, PORTA.meia, PORTA.arranque + 0.1, PORTA.arranque + 0.1)]}
        />
      </Trelica>
      <PortaAberta textura={porta} meia={PORTA.meia} altura={PORTA.arranque} cor={TECA} />
      <Caixa posicao={[0, 0.06, FRENTE + 0.45]} tamanho={[3.2, 0.12, 0.9]} cor="#d9a78a" />

      {JANELA.centros.map((x) => (
        <Janela
          key={x}
          x={x}
          geometrias={geometrias}
          reflexo={reflexo}
          recorte={recorte}
          reboco={reboco}
          friso={entalhe}
        />
      ))}

      {/* Painéis de treliça nos cantos */}
      {[-6.03, 6.03].map((x) => (
        <group key={x} position={[x, 2.2, FRENTE]}>
          <Caixa posicao={[0, 0, 0.01]} tamanho={[0.66, 2.3, 0.04]} cor="#3a1218" />
          <Trelica recorte={recorte} reboco={reboco} repeticao={NO_PAINEL} position={[0, 0, 0.05]}>
            <planeGeometry args={[0.66, 2.3]} />
          </Trelica>
          {[-1.2, 1.2].map((y) => (
            <Caixa key={y} posicao={[0, y, 0.06]} tamanho={[0.86, 0.13, 0.14]} cor={CREME} />
          ))}
          {[-0.37, 0.37].map((dx) => (
            <Caixa key={dx} posicao={[dx, 0, 0.05]} tamanho={[0.09, 2.36, 0.1]} cor={CREME} />
          ))}
        </group>
      ))}

      <Guirlandas />
      {[-2.17, 2.17].map((x) => (
        <group key={x}>
          <Lamparina posicao={[x, 2.75, FRENTE + 0.24]} />
          <Jarro posicao={[x, 0, FRENTE + 0.27]} escala={1.15} />
        </group>
      ))}
      {[-6.03, 6.03].map((x) => (
        <Jarro key={x} posicao={[x, 0, FRENTE + 0.27]} />
      ))}

      <Letreiro fachada={fachada} posicao={[0, 4.55, FRENTE + 0.2]} />
      <Moeda {...placa} altura={9.65} frente={0.9} fase={fachada.giro} />
    </>
  )
}
