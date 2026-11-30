import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  MeshStandardMaterial,
  Object3D,
  SphereGeometry,
} from 'three'
import { resolverColisao } from './colisao'
import { CAIXAS, CIRCULOS, LIMITE, POMBOS } from './layout'

const QUANTIDADE = 7
const VELOCIDADE = 0.55
const FUGA = 2.4
// Distância da pessoa em que os pombos se afastam
const SUSTO = 1.4
const BICADA = 0.7
const ALCANCE_DO_ARREDOR = POMBOS.raio + 1
const MUNDO = { caixas: CAIXAS, circulos: CIRCULOS, limite: LIMITE, raio: 0.12 }
const MAXIMO_MIGALHAS = 40
const GRAVIDADE = 9.8
// Tempo que uma migalha fica no chão antes de sumir, se nenhum pombo comer
const VIDA_NO_CHAO = 14

// Peças do pombo, em metros, com o bico apontando para +z
const geometrias = {
  corpo: new SphereGeometry(0.1, 14, 10),
  asa: new SphereGeometry(0.1, 10, 8),
  cauda: new BoxGeometry(0.09, 0.018, 0.13),
  pescoco: new SphereGeometry(0.055, 12, 8),
  cabeca: new SphereGeometry(0.043, 12, 8),
  bico: new ConeGeometry(0.011, 0.04, 6),
  olho: new SphereGeometry(0.008, 6, 4),
  perna: new CylinderGeometry(0.006, 0.006, 0.09, 5),
  migalha: new BoxGeometry(0.04, 0.022, 0.032),
}
const materiais = {
  corpo: new MeshStandardMaterial({ color: '#8c929b', roughness: 0.85 }),
  asa: new MeshStandardMaterial({ color: '#767c86', roughness: 0.85 }),
  cauda: new MeshStandardMaterial({ color: '#4f545c', roughness: 0.85 }),
  pescoco: new MeshStandardMaterial({
    color: '#5e6a78',
    roughness: 0.35,
    metalness: 0.45,
    emissive: '#1f3a2c',
    emissiveIntensity: 0.25,
  }),
  cabeca: new MeshStandardMaterial({ color: '#5a606b', roughness: 0.8 }),
  bico: new MeshStandardMaterial({ color: '#d6c2a8', roughness: 0.7 }),
  olho: new MeshStandardMaterial({ color: '#e0782c', roughness: 0.4 }),
  perna: new MeshStandardMaterial({ color: '#c46f6a', roughness: 0.8 }),
  migalha: new MeshStandardMaterial({ color: '#e8d2a0', roughness: 0.9 }),
}

function pontoNoArredor(raio = POMBOS.raio) {
  const angulo = Math.random() * Math.PI * 2
  const distancia = Math.sqrt(Math.random()) * raio
  return { x: POMBOS.x + Math.cos(angulo) * distancia, z: POMBOS.z + Math.sin(angulo) * distancia }
}

function diferencaDeAngulo(de, para) {
  const volta = Math.PI * 2
  return ((((para - de + Math.PI) % volta) + volta) % volta) - Math.PI
}

// Migalhas jogadas pela senhora: voam em arco, caem e ficam no chão até um pombo comer
export function useMigalhas() {
  return useMemo(() => {
    const lista = []
    return {
      lista,
      lancar(migalha) {
        if (lista.length >= MAXIMO_MIGALHAS) lista.shift()
        lista.push({ ...migalha, noChao: false, vida: VIDA_NO_CHAO, reservada: false })
      },
    }
  }, [])
}

export function Migalhas({ migalhas }) {
  const malha = useRef(null)
  const auxiliar = useMemo(() => new Object3D(), [])

  useFrame((_, delta) => {
    const passo = Math.min(delta, 0.05)
    const { lista } = migalhas
    for (let i = lista.length - 1; i >= 0; i--) {
      const m = lista[i]
      if (!m.noChao) {
        m.vy -= GRAVIDADE * passo
        m.x += m.vx * passo
        m.y += m.vy * passo
        m.z += m.vz * passo
        if (m.y <= 0.01) {
          m.y = 0.01
          m.noChao = true
        }
      } else {
        m.vida -= passo
        if (m.vida <= 0) lista.splice(i, 1)
      }
    }
    for (let i = 0; i < MAXIMO_MIGALHAS; i++) {
      const m = lista[i]
      auxiliar.position.set(m ? m.x : 0, m ? m.y : -1, m ? m.z : 0)
      auxiliar.rotation.set(0, i * 1.7, 0)
      auxiliar.updateMatrix()
      malha.current.setMatrixAt(i, auxiliar.matrix)
    }
    malha.current.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh
      ref={malha}
      args={[geometrias.migalha, materiais.migalha, MAXIMO_MIGALHAS]}
      frustumCulled={false}
    />
  )
}

function Pombo({ estado }) {
  const corpo = useRef(null)
  const cabeca = useRef(null)
  const asas = useRef([])

  useLayoutEffect(() => {
    estado.pecas = { corpo: corpo.current, cabeca: cabeca.current, asas: asas.current }
  }, [estado])

  const peca = (nome, props) => (
    <mesh geometry={geometrias[nome]} material={materiais[nome]} castShadow {...props} />
  )

  return (
    <group ref={corpo}>
      {peca('corpo', { position: [0, 0.14, 0], scale: [0.9, 0.85, 1.4] })}
      {[-1, 1].map((lado, i) => (
        <group key={lado} position={[lado * 0.07, 0.16, -0.01]} ref={(o) => (asas.current[i] = o)}>
          {peca('asa', { position: [lado * 0.01, 0, -0.02], scale: [0.3, 0.55, 1.25] })}
        </group>
      ))}
      {peca('cauda', { position: [0, 0.13, -0.17], rotation: [0.25, 0, 0] })}
      {peca('perna', { position: [-0.03, 0.045, 0.01] })}
      {peca('perna', { position: [0.03, 0.045, 0.01] })}
      <group ref={cabeca} position={[0, 0.19, 0.1]}>
        {peca('pescoco', { position: [0, 0.01, 0], scale: [1, 1.25, 1] })}
        {peca('cabeca', { position: [0, 0.075, 0.025] })}
        {peca('bico', { position: [0, 0.07, 0.075], rotation: [Math.PI / 2, 0, 0] })}
        {peca('olho', { position: [-0.03, 0.085, 0.045] })}
        {peca('olho', { position: [0.03, 0.085, 0.045] })}
      </group>
    </group>
  )
}

// Pombos que andam balançando a cabeça, bicam as migalhas e se afastam de quem chega perto
export default function Pombos({ migalhas, posicao }) {
  const bando = useMemo(
    () =>
      Array.from({ length: QUANTIDADE }, (_, i) => {
        const lugar = pontoNoArredor()
        return {
          id: i,
          x: lugar.x,
          z: lugar.z,
          rumo: Math.random() * Math.PI * 2,
          alvo: null,
          migalha: null,
          bicando: 0,
          espera: Math.random() * 2,
          tempo: Math.random() * 10,
          voando: 0,
          pecas: null,
        }
      }),
    [],
  )

  useFrame((_, delta) => {
    const passo = Math.min(delta, 0.05)
    const pessoa = posicao.current
    for (const pombo of bando) {
      if (!pombo.pecas) continue
      pombo.tempo += passo
      // A migalha pode ter sumido ou sido comida por outro
      if (pombo.migalha && !migalhas.lista.includes(pombo.migalha)) {
        pombo.migalha = null
        pombo.bicando = 0
      }
      const longe = Math.hypot(pessoa.x - pombo.x, pessoa.z - pombo.z)
      let velocidade = 0

      if (longe < SUSTO) {
        // Foge para o lado oposto ao da pessoa
        const dx = (pombo.x - pessoa.x) / (longe || 1)
        const dz = (pombo.z - pessoa.z) / (longe || 1)
        pombo.alvo = { x: pombo.x + dx * 1.6, z: pombo.z + dz * 1.6 }
        pombo.voando = 0.6
        if (pombo.migalha) pombo.migalha.reservada = false
        pombo.migalha = null
        pombo.bicando = 0
      }

      if (pombo.bicando > 0) {
        pombo.bicando -= passo
        if (pombo.bicando <= 0 && pombo.migalha) {
          const indice = migalhas.lista.indexOf(pombo.migalha)
          if (indice >= 0) migalhas.lista.splice(indice, 1)
          pombo.migalha = null
        }
      } else if (pombo.voando > 0) {
        pombo.voando -= passo
        velocidade = FUGA
      } else {
        // Procura a migalha livre mais próxima que já caiu
        if (!pombo.migalha) {
          let melhor = null
          let menor = 2.5
          for (const m of migalhas.lista) {
            if (!m.noChao || m.reservada) continue
            const d = Math.hypot(m.x - pombo.x, m.z - pombo.z)
            if (d < menor) {
              menor = d
              melhor = m
            }
          }
          if (melhor) {
            melhor.reservada = true
            pombo.migalha = melhor
          }
        }
        if (pombo.migalha) {
          pombo.alvo = { x: pombo.migalha.x, z: pombo.migalha.z }
          velocidade = VELOCIDADE * 1.4
        } else {
          pombo.espera -= passo
          if (pombo.espera <= 0 || !pombo.alvo) {
            // Longe do canto, volta; perto, passeia por ele
            const fora = Math.hypot(pombo.x - POMBOS.x, pombo.z - POMBOS.z) > ALCANCE_DO_ARREDOR
            pombo.alvo = fora ? pontoNoArredor() : pontoNoArredor(ALCANCE_DO_ARREDOR)
            pombo.espera = 1.5 + Math.random() * 3
          }
          velocidade = VELOCIDADE
        }
      }

      let andando = false
      if (pombo.alvo && velocidade > 0) {
        const dx = pombo.alvo.x - pombo.x
        const dz = pombo.alvo.z - pombo.z
        const distancia = Math.hypot(dx, dz)
        // Bico a 0,1 m do centro do corpo
        const chegou = pombo.migalha ? 0.1 : 0.05
        if (distancia > chegou) {
          const avanco = Math.min(distancia - chegou, velocidade * passo)
          pombo.x += (dx / distancia) * avanco
          pombo.z += (dz / distancia) * avanco
          resolverColisao(pombo, MUNDO)
          const rumo = Math.atan2(dx, dz)
          pombo.rumo += diferencaDeAngulo(pombo.rumo, rumo) * Math.min(1, passo * 10)
          andando = true
        } else if (pombo.migalha) {
          pombo.bicando = BICADA
        } else {
          pombo.alvo = null
        }
      }

      const { corpo, cabeca, asas } = pombo.pecas
      const voo = pombo.voando > 0
      corpo.position.set(pombo.x, voo ? Math.abs(Math.sin(pombo.tempo * 14)) * 0.12 : 0, pombo.z)
      corpo.rotation.y = pombo.rumo
      // Andando, a cabeça vai e volta; bicando, desce até o chão
      const balanco = andando && !voo ? Math.sin(pombo.tempo * 11) * 0.025 : 0
      const bicada = pombo.bicando > 0 ? Math.abs(Math.sin(pombo.tempo * 16)) : 0
      cabeca.position.z = 0.1 + balanco + bicada * 0.04
      cabeca.position.y = 0.19 - bicada * 0.13
      cabeca.rotation.x = bicada * 1.1
      const batida = voo ? Math.sin(pombo.tempo * 40) * 0.9 : 0
      asas[0].rotation.z = -batida
      asas[1].rotation.z = batida
    }
  })

  return bando.map((estado) => <Pombo key={estado.id} estado={estado} />)
}
