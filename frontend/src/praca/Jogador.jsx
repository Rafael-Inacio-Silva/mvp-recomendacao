import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import {
  CAIXAS,
  CIRCULOS,
  FACHADAS,
  LIMITE,
  RAIO_JOGADOR,
  alvoProximo,
  atendente,
  emFrenteAoTotem,
} from './layout'
import { resolverColisao } from './colisao'
import { FORMAS } from './totemFormas'

// A animação acompanha a distância percorrida, então os pés não deslizam em nenhuma das duas
export const VELOCIDADE = 1.5
export const CORRIDA = 4.5
const GIRO_TECLADO = 1.8
// Câmera atrás da personagem, mirando a altura do pescoço
const DISTANCIA_CAMERA = 3.6
const ALTURA_DO_PIVO = 1.5
const INCLINACAO = { minima: -0.85, maxima: 0.3, inicial: -0.2 }
const VIRADA = 12
// Aproximação da câmera na tela do totem
const DURACAO_DO_ZOOM = 0.7
const MUNDO = { caixas: CAIXAS, circulos: CIRCULOS, limite: LIMITE, raio: RAIO_JOGADOR }
const TECLAS = [
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ShiftLeft',
  'ShiftRight',
]

// Distância que a câmera pode recuar sem entrar numa construção ou na fonte
function distanciaLivre(pivo, direcao) {
  for (let recuo = 0.3; recuo <= DISTANCIA_CAMERA; recuo += 0.1) {
    const x = pivo.x - direcao.x * recuo
    const z = pivo.z - direcao.z * recuo
    const bate =
      CAIXAS.some(
        (c) => x > c.minX - 0.15 && x < c.maxX + 0.15 && z > c.minZ - 0.15 && z < c.maxZ + 0.15,
      ) || CIRCULOS.some((c) => c.raio >= 1 && Math.hypot(x - c.x, z - c.z) < c.raio + 0.15)
    if (bate) return Math.max(0.6, recuo - 0.25)
  }
  return DISTANCIA_CAMERA
}

// Diferença de ângulo pelo caminho mais curto
function diferencaDeAngulo(de, para) {
  const volta = Math.PI * 2
  return ((((para - de + Math.PI) % volta) + volta) % volta) - Math.PI
}

// Na conversa, o painel ocupa a direita (ou a parte de baixo, com a tela em pé),
// e a atendente fica no espaço livre
function enquadrarAtendente(fachada, emPe) {
  const { x, z, giro } = atendente(fachada)
  const distancia = emPe ? 1.9 : 1.5
  const aoLado = emPe ? 0 : 0.55
  return {
    x: x + Math.sin(giro) * distancia + Math.cos(giro) * aoLado,
    z: z + Math.cos(giro) * distancia - Math.sin(giro) * aoLado,
    giro,
    altura: emPe ? 0.65 : 1.25,
  }
}

// Câmera em terceira pessoa; antes da entrada, gira em volta da fonte
export default function Jogador({
  posicao,
  joystick,
  entrou,
  pausado,
  foco,
  teleporte,
  aoAproximar,
}) {
  const camera = useThree((estado) => estado.camera)
  const tela = useThree((estado) => estado.gl.domElement)
  const emPe = useThree((estado) => estado.size.width < estado.size.height)
  const teclas = useRef(new Set())
  const olhar = useRef({ giro: posicao.current.giro, inclinacao: INCLINACAO.inicial })
  const marcha = useRef({ x: 0, z: 0 })
  const recuo = useRef(DISTANCIA_CAMERA)
  const perto = useRef(null)
  const tempo = useRef(0)
  // 0 é a visão de quem anda; 1, a tela do totem
  const zoom = useRef(0)
  const alvoDoZoom = useRef(null)
  const semMovimento = useRef(matchMedia('(prefers-reduced-motion: reduce)').matches)

  useEffect(() => {
    camera.rotation.order = 'YXZ'
  }, [camera])

  // Depois de um salto, olha na direção do novo lugar
  useEffect(() => {
    if (!teleporte) return
    marcha.current = { x: 0, z: 0 }
    olhar.current = { giro: posicao.current.giro, inclinacao: INCLINACAO.inicial }
    posicao.current.rumo = posicao.current.giro
    zoom.current = 0
  }, [teleporte])

  // Em tela em pé, abre o campo de visão para a cena não ficar estreita
  useEffect(() => {
    camera.fov = emPe ? 84 : 70
    camera.updateProjectionMatrix()
  }, [camera, emPe])

  useEffect(() => {
    if (pausado || !entrou) {
      teclas.current.clear()
      marcha.current = { x: 0, z: 0 }
    }
  }, [pausado, entrou])

  useEffect(() => {
    function girar(dx, dy, sensibilidade) {
      const alvo = olhar.current
      alvo.giro -= dx * sensibilidade
      alvo.inclinacao = Math.min(
        INCLINACAO.maxima,
        Math.max(INCLINACAO.minima, alvo.inclinacao - dy * sensibilidade),
      )
    }
    function pressionar(evento) {
      if (!TECLAS.includes(evento.code) || evento.target.closest?.('select, input, dialog')) return
      if (evento.code.startsWith('Arrow')) evento.preventDefault()
      teclas.current.add(evento.code)
    }
    const soltar = (evento) => teclas.current.delete(evento.code)
    const limpar = () => teclas.current.clear()
    // Arrastar na cena gira a câmera, com o mouse (botão esquerdo) ou com o dedo; o cursor fica livre
    let arraste = null
    function tocar(evento) {
      if (arraste || (evento.pointerType === 'mouse' && evento.button !== 0)) return
      arraste = { id: evento.pointerId, x: evento.clientX, y: evento.clientY }
      tela.classList.add('arrastando')
    }
    function arrastar(evento) {
      if (arraste?.id !== evento.pointerId) return
      const sensibilidade = evento.pointerType === 'touch' ? 0.005 : 0.004
      girar(evento.clientX - arraste.x, evento.clientY - arraste.y, sensibilidade)
      arraste.x = evento.clientX
      arraste.y = evento.clientY
    }
    function largar(evento) {
      if (arraste?.id !== evento.pointerId) return
      arraste = null
      tela.classList.remove('arrastando')
    }

    window.addEventListener('keydown', pressionar)
    window.addEventListener('keyup', soltar)
    window.addEventListener('blur', limpar)
    tela.addEventListener('pointerdown', tocar)
    window.addEventListener('pointermove', arrastar)
    window.addEventListener('pointerup', largar)
    window.addEventListener('pointercancel', largar)
    return () => {
      window.removeEventListener('keydown', pressionar)
      window.removeEventListener('keyup', soltar)
      window.removeEventListener('blur', limpar)
      tela.removeEventListener('pointerdown', tocar)
      window.removeEventListener('pointermove', arrastar)
      window.removeEventListener('pointerup', largar)
      window.removeEventListener('pointercancel', largar)
    }
  }, [tela])

  useFrame((_, delta) => {
    // Limita o passo para não atravessar objetos quando o quadro demora
    const passo = Math.min(delta, 0.05)

    if (!entrou) {
      if (!semMovimento.current) tempo.current += passo
      const angulo = tempo.current * 0.07 + 0.5
      camera.position.set(Math.sin(angulo) * 13, 6.5, Math.cos(angulo) * 13)
      camera.lookAt(0, 1.8, 0)
      return
    }

    const ponto = posicao.current
    const aperta = (...codigos) => codigos.some((c) => teclas.current.has(c))
    if (ponto.rumo === undefined) ponto.rumo = ponto.giro
    ponto.movimento = 'parado'

    if (!pausado) {
      if (aperta('ArrowLeft')) olhar.current.giro += GIRO_TECLADO * passo
      if (aperta('ArrowRight')) olhar.current.giro -= GIRO_TECLADO * passo

      let frente = (aperta('KeyW', 'ArrowUp') ? 1 : 0) - (aperta('KeyS', 'ArrowDown') ? 1 : 0)
      let lado = (aperta('KeyD') ? 1 : 0) - (aperta('KeyA') ? 1 : 0)
      frente += joystick.current.frente
      lado += joystick.current.lado
      const tamanho = Math.hypot(frente, lado)
      const correndo = aperta('ShiftLeft', 'ShiftRight')
      const limite = correndo ? CORRIDA : (ponto.velocidadeDeCaminhada ?? VELOCIDADE)
      const escala = tamanho > 0.05 ? limite / Math.max(1, tamanho) : 0
      const seno = Math.sin(olhar.current.giro)
      const cosseno = Math.cos(olhar.current.giro)
      const alvoX = (-seno * frente + cosseno * lado) * escala
      const alvoZ = (-cosseno * frente - seno * lado) * escala
      const v = marcha.current
      // Preserva o tempo de movimento em quadros lentos e verifica colisões a cada subpasso.
      const tempoMovimento = Math.min(delta, 0.25)
      const partes = Math.max(1, Math.ceil(tempoMovimento / 0.025))
      const intervalo = tempoMovimento / partes
      for (let i = 0; i < partes; i++) {
        const diferenca = Math.hypot(alvoX - v.x, alvoZ - v.z)
        const freando = Math.hypot(alvoX, alvoZ) < Math.hypot(v.x, v.z)
        const ganho = diferenca
          ? Math.min(1, ((limite / (freando ? 0.22 : 0.35)) * intervalo) / diferenca)
          : 1
        v.x += (alvoX - v.x) * ganho
        v.z += (alvoZ - v.z) * ganho
        if (v.x || v.z) {
          const x = ponto.x
          const z = ponto.z
          ponto.x += v.x * intervalo
          ponto.z += v.z * intervalo
          resolverColisao(ponto, MUNDO)
          // A personagem vira aos poucos para o lado em que anda
          const dx = ponto.x - x
          const dz = ponto.z - z
          const rumo = Math.hypot(dx, dz) > 0.00001 ? Math.atan2(-dx, -dz) : ponto.rumo
          ponto.rumo += diferencaDeAngulo(ponto.rumo, rumo) * Math.min(1, intervalo * VIRADA)
          if (Math.hypot(dx, dz) > 0.00001) ponto.movimento = correndo ? 'correr' : 'andar'
        }
      }
    }

    // Pausado, a direção guardada não muda: é a que vale ao fechar o totem
    if (!pausado) ponto.giro = olhar.current.giro
    const { giro, inclinacao } = olhar.current
    const direcao = {
      x: -Math.sin(giro) * Math.cos(inclinacao),
      y: Math.sin(inclinacao),
      z: -Math.cos(giro) * Math.cos(inclinacao),
    }
    const pivo = { x: ponto.x, y: ALTURA_DO_PIVO, z: ponto.z }
    // Encurta na hora ao encostar numa parede e volta devagar
    const livre = distanciaLivre(pivo, direcao)
    recuo.current =
      livre < recuo.current
        ? livre
        : recuo.current + (livre - recuo.current) * Math.min(1, passo * 4)
    const base = {
      x: pivo.x - direcao.x * recuo.current,
      y: Math.max(0.35, pivo.y - direcao.y * recuo.current),
      z: pivo.z - direcao.z * recuo.current,
    }
    camera.position.set(base.x, base.y, base.z)
    camera.rotation.set(inclinacao, giro, 0)

    if (foco?.conversa) {
      alvoDoZoom.current = enquadrarAtendente(foco, emPe)
    } else if (foco) {
      // Quanto maior a tela, mais longe a câmera para
      const { tela: visor } = FORMAS[foco.id]
      alvoDoZoom.current = {
        ...emFrenteAoTotem(foco, visor.altura * 0.95),
        altura: visor.y,
      }
    }
    const andamento = semMovimento.current ? 1 : delta / DURACAO_DO_ZOOM
    zoom.current = Math.min(1, Math.max(0, zoom.current + (foco ? andamento : -andamento)))
    if (zoom.current > 0 && alvoDoZoom.current) {
      const alvo = alvoDoZoom.current
      const t = zoom.current * zoom.current * (3 - 2 * zoom.current)
      camera.position.set(
        base.x + (alvo.x - base.x) * t,
        base.y + (alvo.altura - base.y) * t,
        base.z + (alvo.z - base.z) * t,
      )
      // Gira pelo caminho mais curto
      const diferenca = diferencaDeAngulo(giro, alvo.giro)
      camera.rotation.set(inclinacao * (1 - t), giro + diferenca * t, 0)
    }

    const id = alvoProximo(ponto)
    if (id !== perto.current) {
      perto.current = id
      aoAproximar(id)
    }
  }, -1)

  return null
}
