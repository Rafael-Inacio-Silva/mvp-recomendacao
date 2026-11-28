import React, { useEffect, useMemo } from 'react'
import { useLoader } from '@react-three/fiber'
import {
  CubicBezierCurve3,
  CurvePath,
  DoubleSide,
  EquirectangularReflectionMapping,
  LineCurve3,
  QuadraticBezierCurve3,
  Shape,
  ShapeGeometry,
  SRGBColorSpace,
  TextureLoader,
  Vector3,
} from 'three'
import { caixaEmMetros, formaEmArco, furoEmArco, molduraEmArco, placaExtrudada } from './alvenaria'
import { FACHADA } from './layout'
import Letreiro from './Letreiro'
import Moeda from './Moeda'
import { useTexturaRepetida } from './texturas'
import { Arandela, Beirada, Cacto, Floreira, PapelPicado, Pimentas, Vaso } from './MexicanoEnfeites'

const { largura: LARGURA, altura: ALTURA, profundidade } = FACHADA
const FRENTE = profundidade / 2
const PAREDE = 0.35
const FUNDO = -2.1
const PORTA = { meia: 1.3, arranque: 2.35 }
const JANELA = { centros: [-4.1, 4.1], meia: 1.35, base: 0.95, arranque: 2.35 }
const FORRO = 4.1
// Tamanho, em metros, coberto por cada imagem
const REBOCO = [3, 2]
const AZULEJO = [0.56, 0.56]
const CREME = '#f0d9a8'
const AZUL = '#1f4f9a'
const MADEIRA = '#5a321c'

// Parede da frente com a porta e as janelas recortadas
function criarFrente() {
  const meia = LARGURA / 2
  const forma = new Shape()
  forma.moveTo(-meia, 0)
  forma.lineTo(-PORTA.meia, 0)
  forma.lineTo(-PORTA.meia, PORTA.arranque)
  forma.absarc(0, PORTA.arranque, PORTA.meia, Math.PI, 0, true)
  forma.lineTo(PORTA.meia, 0)
  forma.lineTo(meia, 0)
  forma.lineTo(meia, ALTURA)
  forma.lineTo(-meia, ALTURA)
  forma.holes = JANELA.centros.map((x) => furoEmArco(x, JANELA.meia, JANELA.base, JANELA.arranque))
  return placaExtrudada(forma, PAREDE, REBOCO)
}

// Contorno curvo do frontão, de um lado ao outro
const ponto = (x, y) => new Vector3(x, y, 0)
const CURVAS = [
  new LineCurve3(ponto(-3.3, 5.35), ponto(-3.3, 5.95)),
  new QuadraticBezierCurve3(ponto(-3.3, 5.95), ponto(-1.75, 6.0), ponto(-1.6, 6.7)),
  new CubicBezierCurve3(ponto(-1.6, 6.7), ponto(-1.4, 7.8), ponto(1.4, 7.8), ponto(1.6, 6.7)),
  new QuadraticBezierCurve3(ponto(1.6, 6.7), ponto(1.75, 6.0), ponto(3.3, 5.95)),
  new LineCurve3(ponto(3.3, 5.95), ponto(3.3, 5.35)),
]

function criarFrontao() {
  const pontos = CURVAS.flatMap((curva, i) => curva.getPoints(24).slice(i ? 1 : 0))
  const forma = new Shape()
  pontos.forEach((p, i) => (i ? forma.lineTo(p.x, p.y) : forma.moveTo(p.x, p.y)))
  return placaExtrudada(forma, 0.34, REBOCO)
}

function useGeometrias() {
  const geometrias = useMemo(() => {
    const contorno = new CurvePath()
    CURVAS.forEach((curva) => contorno.add(curva))
    const rodape = LARGURA / 2 - PORTA.meia - 0.3
    return {
      frente: criarFrente(),
      frontao: criarFrontao(),
      contorno,
      lado: caixaEmMetros(PAREDE, ALTURA, FRENTE - PAREDE - FUNDO, REBOCO),
      costas: caixaEmMetros(LARGURA, ALTURA, 0.2, REBOCO),
      rodape: caixaEmMetros(rodape, 0.62, 0.08, AZULEJO),
      arcoDaPorta: placaExtrudada(
        molduraEmArco(0, PORTA.meia, 0, PORTA.arranque, 0.28, false),
        0.12,
        AZULEJO,
      ),
      molduraDaJanela: placaExtrudada(
        molduraEmArco(0, JANELA.meia, JANELA.base, JANELA.arranque, 0.17, true),
        0.12,
        [1, 1],
      ),
      vidro: new ShapeGeometry(formaEmArco(0, JANELA.meia, JANELA.base, JANELA.arranque), 28),
      larguraDoRodape: rodape,
    }
  }, [])
  useEffect(() => () => Object.values(geometrias).forEach((g) => g.dispose?.()), [geometrias])
  return geometrias
}

function Caixa({ posicao, tamanho, cor, giro, brilho = 0 }) {
  return (
    <mesh position={posicao} rotation={giro} castShadow receiveShadow>
      <boxGeometry args={tamanho} />
      <meshStandardMaterial color={cor} emissive={cor} emissiveIntensity={brilho} />
    </mesh>
  )
}

// Vidro quase transparente que reflete o céu
function useReflexoDoCeu() {
  const original = useLoader(TextureLoader, '/texturas/ceu.webp')
  const reflexo = useMemo(() => {
    const copia = original.clone()
    copia.mapping = EquirectangularReflectionMapping
    copia.colorSpace = SRGBColorSpace
    copia.needsUpdate = true
    return copia
  }, [original])
  useEffect(() => () => reflexo.dispose(), [reflexo])
  return reflexo
}

function Janela({ x, geometrias, reflexo }) {
  const apice = JANELA.arranque + JANELA.meia
  return (
    <group position={[x, 0, 0]}>
      <mesh geometry={geometrias.molduraDaJanela} position={[0, 0, FRENTE - 0.02]} castShadow>
        <meshStandardMaterial color={CREME} roughness={0.85} />
      </mesh>
      <mesh geometry={geometrias.vidro} position={[0, 0, FRENTE - 0.2]}>
        <meshBasicMaterial envMap={reflexo} transparent opacity={0.16} depthWrite={false} />
      </mesh>
      {/* Caixilhos de madeira */}
      <Caixa
        posicao={[0, (JANELA.base + apice) / 2, FRENTE - 0.17]}
        tamanho={[0.09, apice - JANELA.base, 0.07]}
        cor={MADEIRA}
      />
      <Caixa
        posicao={[0, JANELA.arranque, FRENTE - 0.17]}
        tamanho={[JANELA.meia * 2, 0.09, 0.07]}
        cor={MADEIRA}
      />
      {[-0.68, 0.68].map((dx) => (
        <Caixa
          key={dx}
          posicao={[dx, (JANELA.base + JANELA.arranque) / 2, FRENTE - 0.17]}
          tamanho={[0.055, JANELA.arranque - JANELA.base, 0.05]}
          cor={MADEIRA}
        />
      ))}
      {[-Math.PI / 4, Math.PI / 4].map((giro) => (
        <Caixa
          key={giro}
          posicao={[
            (-Math.sin(giro) * JANELA.meia) / 2,
            JANELA.arranque + (Math.cos(giro) * JANELA.meia) / 2,
            FRENTE - 0.17,
          ]}
          tamanho={[0.055, JANELA.meia, 0.05]}
          giro={[0, 0, giro]}
          cor={MADEIRA}
        />
      ))}
      <Caixa
        posicao={[0, JANELA.base - 0.2, FRENTE + 0.16]}
        tamanho={[JANELA.meia * 2 + 0.45, 0.13, 0.36]}
        cor={CREME}
      />
      {[-0.82, 0, 0.82].map((dx) => (
        <Floreira key={dx} posicao={[dx, JANELA.base - 0.13, FRENTE + 0.17]} />
      ))}
    </group>
  )
}

// Folhas da porta abertas para dentro; a imagem é espelhada na direita
function Porta({ textura }) {
  const folha = PORTA.meia - 0.04
  return [-1, 1].map((lado) => (
    <group
      key={lado}
      position={[lado * (PORTA.meia - 0.02), 0, FRENTE - PAREDE + 0.04]}
      rotation={[0, -lado * 1.15, 0]}
    >
      <group position={[(-lado * folha) / 2, PORTA.arranque / 2, 0]} scale={[-lado, 1, 1]}>
        <mesh castShadow>
          <boxGeometry args={[folha, PORTA.arranque, 0.09]} />
          <meshStandardMaterial color={MADEIRA} />
        </mesh>
        {[1, -1].map((face) => (
          <mesh
            key={face}
            position={[0, 0, face * 0.047]}
            rotation={[0, face === 1 ? 0 : Math.PI, 0]}
          >
            <planeGeometry args={[folha, PORTA.arranque]} />
            <meshStandardMaterial {...textura} roughness={0.7} metalness={0} />
          </mesh>
        ))}
      </group>
    </group>
  ))
}

// Mesa posta perto de cada janela, para dar profundidade
function MesaDeDentro({ x }) {
  return (
    <group position={[x, 0.16, 0.2]}>
      <mesh position={[0, 0.76, 0]} castShadow>
        <cylinderGeometry args={[0.56, 0.62, 0.14, 24]} />
        <meshStandardMaterial color="#c0392b" emissive="#c0392b" emissiveIntensity={0.18} />
      </mesh>
      <mesh position={[0, 0.84, 0]}>
        <cylinderGeometry args={[0.38, 0.38, 0.025, 24]} />
        <meshStandardMaterial color="#f2c14e" emissive="#f2c14e" emissiveIntensity={0.18} />
      </mesh>
      <mesh position={[0, 0.38, 0]}>
        <cylinderGeometry args={[0.07, 0.2, 0.76, 10]} />
        <meshStandardMaterial color={MADEIRA} />
      </mesh>
      <Vaso posicao={[0, 0.85, 0]} escala={0.35} />
      {[-0.82, 0.82].map((dx) => (
        <group key={dx} position={[dx, 0, 0]}>
          <Caixa posicao={[0, 0.48, 0]} tamanho={[0.44, 0.08, 0.44]} cor="#8a4b24" brilho={0.1} />
          <Caixa
            posicao={[Math.sign(dx) * 0.2, 0.84, 0]}
            tamanho={[0.06, 0.66, 0.44]}
            cor="#8a4b24"
            brilho={0.1}
          />
          <Caixa posicao={[0, 0.23, 0]} tamanho={[0.36, 0.46, 0.36]} cor={MADEIRA} />
        </group>
      ))}
    </group>
  )
}

function Interior({ reboco }) {
  const fundo = useLoader(TextureLoader, '/texturas/mexicano/interior.webp')
  const imagem = useMemo(() => {
    const copia = fundo.clone()
    copia.colorSpace = SRGBColorSpace
    copia.anisotropy = 8
    copia.needsUpdate = true
    return copia
  }, [fundo])
  useEffect(() => () => imagem.dispose(), [imagem])
  const dentro = LARGURA - PAREDE * 2
  const meioDoPiso = (FRENTE + FUNDO) / 2
  return (
    <>
      <mesh position={[0, FORRO / 2, FUNDO + 0.12]}>
        <planeGeometry args={[dentro, FORRO]} />
        <meshBasicMaterial map={imagem} color="#e9dccb" toneMapped={false} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, meioDoPiso]} receiveShadow>
        <planeGeometry args={[dentro, FRENTE - FUNDO]} />
        <meshStandardMaterial color="#8e4526" emissive="#8e4526" emissiveIntensity={0.15} />
      </mesh>
      {/* Forro com vigas */}
      <mesh position={[0, FORRO + 0.06, meioDoPiso - 0.15]}>
        <boxGeometry args={[dentro, 0.12, FRENTE - FUNDO - 0.4]} />
        <meshStandardMaterial {...reboco} color="#8a5a3a" />
      </mesh>
      {[-5.2, -2.6, 0, 2.6, 5.2].map((x) => (
        <Caixa
          key={x}
          posicao={[x, FORRO - 0.07, meioDoPiso]}
          tamanho={[0.2, 0.16, FRENTE - FUNDO - 0.45]}
          cor={MADEIRA}
        />
      ))}
      {JANELA.centros.map((x) => (
        <MesaDeDentro key={x} x={x} />
      ))}
      {[-4.1, 0, 4.1].map((x) => (
        <group key={x} position={[x, 3.25, -0.4]}>
          <mesh position={[0, 0.45, 0]}>
            <cylinderGeometry args={[0.012, 0.012, 0.75, 6]} />
            <meshStandardMaterial {...FERRO_ESCURO} />
          </mesh>
          <mesh>
            <sphereGeometry args={[0.27, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial
              color="#d99a45"
              emissive="#ffab3d"
              emissiveIntensity={0.75}
              side={DoubleSide}
            />
          </mesh>
        </group>
      ))}
      <pointLight position={[0, 3, 0.2]} color="#ffb45c" intensity={14} distance={9} />
    </>
  )
}

const FERRO_ESCURO = { color: '#2a2320', roughness: 0.6 }

// Telhado inclinado de telhas de barro, com as pontas das vigas aparentes
function Telhado() {
  const telhas = useTexturaRepetida('mexicano/telha', 1)
  const mapas = useMemo(() => {
    const copias = {}
    for (const nome of ['map', 'normalMap']) {
      copias[nome] = telhas[nome].clone()
      copias[nome].repeat.set(6, 1.15)
      copias[nome].needsUpdate = true
    }
    return copias
  }, [telhas])
  useEffect(() => () => Object.values(mapas).forEach((t) => t.dispose()), [mapas])
  const beira = { y: 5.42, z: 2.12 }
  const cume = { y: 6.3, z: -2.2 }
  const comprimento = Math.hypot(cume.y - beira.y, beira.z - cume.z)
  const giro = Math.atan2(cume.y - beira.y, beira.z - cume.z)
  const meio = [0, (beira.y + cume.y) / 2, (beira.z + cume.z) / 2]
  return (
    <>
      <mesh position={meio} rotation={[-Math.PI / 2 + giro, 0, 0]} receiveShadow castShadow>
        <planeGeometry args={[LARGURA + 0.5, comprimento]} />
        <meshStandardMaterial {...mapas} roughness={0.85} side={DoubleSide} />
      </mesh>
      <Caixa
        posicao={[0, meio[1] - 0.09, meio[2]]}
        tamanho={[LARGURA + 0.5, 0.1, comprimento - 0.06]}
        giro={[giro, 0, 0]}
        cor={MADEIRA}
      />
      <Beirada largura={LARGURA + 0.5} altura={beira.y + 0.02} frente={beira.z - 0.1} giro={giro} />
      <mesh position={[0, cume.y, cume.z]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.14, 0.14, LARGURA + 0.5, 12]} />
        <meshStandardMaterial color="#a8481f" roughness={0.85} />
      </mesh>
      {Array.from({ length: 12 }, (_, i) => (
        <mesh
          key={i}
          position={[-5.9 + i * (11.8 / 11), 5.14, FRENTE + 0.16]}
          rotation={[Math.PI / 2, 0, 0]}
          castShadow
        >
          <cylinderGeometry args={[0.1, 0.1, 0.34, 10]} />
          <meshStandardMaterial color={MADEIRA} roughness={0.8} />
        </mesh>
      ))}
    </>
  )
}

function Frontao({ geometrias, reboco, azulejo }) {
  return (
    <group position={[0, 0, 1.78]}>
      <mesh geometry={geometrias.frontao} castShadow>
        <meshStandardMaterial {...reboco} color="#efe0d4" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0, 0.34]} castShadow>
        <tubeGeometry args={[geometrias.contorno, 160, 0.09, 10]} />
        <meshStandardMaterial color={CREME} roughness={0.85} />
      </mesh>
      {/* Medalhão de azulejo */}
      <mesh position={[0, 6.45, 0.355]}>
        <circleGeometry args={[0.56, 40]} />
        <meshStandardMaterial {...azulejo.medalhao} roughness={0.35} />
      </mesh>
      <mesh position={[0, 6.45, 0.37]}>
        <torusGeometry args={[0.58, 0.07, 10, 48]} />
        <meshStandardMaterial color={AZUL} roughness={0.35} />
      </mesh>
      {[-3.1, 3.1].map((x) => (
        <Vaso key={x} posicao={[x, 6.02, 0.2]} escala={0.9} />
      ))}
    </group>
  )
}

export default function Mexicano({ fachada, placa }) {
  const geometrias = useGeometrias()
  const reboco = useTexturaRepetida('mexicano/parede', 1)
  const azulejo = useTexturaRepetida('mexicano/azulejo', 1)
  const porta = useTexturaRepetida('mexicano/porta', 1)
  const reflexo = useReflexoDoCeu()
  // No medalhão, o círculo mostra quatro azulejos
  const medalhao = useMemo(() => {
    const copias = {}
    for (const nome of ['map', 'normalMap']) {
      copias[nome] = azulejo[nome].clone()
      copias[nome].repeat.set(0.5, 0.5)
      copias[nome].needsUpdate = true
    }
    return copias
  }, [azulejo])
  useEffect(() => () => Object.values(medalhao).forEach((t) => t.dispose()), [medalhao])
  const xDoRodape = PORTA.meia + 0.3 + geometrias.larguraDoRodape / 2

  const Reboco = <meshStandardMaterial {...reboco} color="#efe0d4" roughness={0.9} />
  return (
    <>
      <mesh
        geometry={geometrias.frente}
        position={[0, 0, FRENTE - PAREDE]}
        castShadow
        receiveShadow
      >
        {Reboco}
      </mesh>
      {[-1, 1].map((lado) => (
        <mesh
          key={lado}
          geometry={geometrias.lado}
          position={[lado * (LARGURA / 2 - PAREDE / 2), ALTURA / 2, (FRENTE - PAREDE + FUNDO) / 2]}
          castShadow
          receiveShadow
        >
          {Reboco}
        </mesh>
      ))}
      <mesh geometry={geometrias.costas} position={[0, ALTURA / 2, FUNDO]} castShadow>
        {Reboco}
      </mesh>

      <Interior reboco={reboco} />
      <Telhado />
      <Frontao geometrias={geometrias} reboco={reboco} azulejo={{ medalhao }} />

      {/* Barrado de azulejos com friso azul */}
      {[-1, 1].map((lado) => (
        <group key={lado}>
          <mesh
            geometry={geometrias.rodape}
            position={[lado * xDoRodape, 0.31, FRENTE + 0.03]}
            receiveShadow
          >
            <meshStandardMaterial {...azulejo} roughness={0.35} />
          </mesh>
          <Caixa
            posicao={[lado * xDoRodape, 0.66, FRENTE + 0.05]}
            tamanho={[geometrias.larguraDoRodape, 0.08, 0.12]}
            cor={AZUL}
          />
        </group>
      ))}

      <mesh geometry={geometrias.arcoDaPorta} position={[0, 0, FRENTE - 0.02]} castShadow>
        <meshStandardMaterial {...azulejo} roughness={0.35} />
      </mesh>
      <Caixa
        posicao={[0, PORTA.arranque + 0.06, FRENTE - 0.2]}
        tamanho={[PORTA.meia * 2, 0.14, 0.14]}
        cor={MADEIRA}
      />
      <Porta textura={porta} />
      <Caixa posicao={[0, 0.06, FRENTE + 0.45]} tamanho={[3.3, 0.12, 0.9]} cor="#c8a98a" />

      {JANELA.centros.map((x) => (
        <Janela key={x} x={x} geometrias={geometrias} reflexo={reflexo} />
      ))}

      {[-2.17, 2.17].map((x) => (
        <group key={x}>
          <Arandela posicao={[x, 2.75, FRENTE + 0.22]} />
          <Cacto posicao={[x, 0, FRENTE + 0.25]} />
        </group>
      ))}
      {[-6.07, 6.07].map((x) => (
        <group key={x}>
          <Pimentas posicao={[x, 3.35, FRENTE + 0.16]} />
          <Cacto posicao={[x, 0, FRENTE + 0.25]} escala={0.85} />
        </group>
      ))}
      <PapelPicado de={-6.4} ate={-2.75} altura={4.86} frente={FRENTE + 0.4} quantas={11} />
      <PapelPicado
        de={2.75}
        ate={6.4}
        altura={4.86}
        frente={FRENTE + 0.4}
        quantas={11}
        inicio={3}
      />

      <Letreiro fachada={fachada} posicao={[0, 4.5, FRENTE + 0.08]} />
      <Moeda {...placa} altura={8.55} frente={1.95} fase={fachada.giro} />
    </>
  )
}
