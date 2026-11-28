import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import {
  ALCANCE_PORTA,
  ALTURA_OLHOS,
  CAIXAS,
  CIRCULOS,
  FACHADAS,
  LIMITE,
  RAIO_JOGADOR,
  porta,
} from './layout'
import { resolverColisao } from './colisao'

const VELOCIDADE = 4.5
const CORRIDA = 7.5
const GIRO_TECLADO = 1.8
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

// Câmera em primeira pessoa; antes da entrada, gira em volta da fonte
export default function Jogador({ posicao, joystick, entrou, pausado, aoAproximar }) {
  const camera = useThree((estado) => estado.camera)
  const tela = useThree((estado) => estado.gl.domElement)
  const emPe = useThree((estado) => estado.size.width < estado.size.height)
  const teclas = useRef(new Set())
  const olhar = useRef({ giro: posicao.current.giro, inclinacao: 0.08 })
  const perto = useRef(null)
  const tempo = useRef(0)
  const semMovimento = useRef(matchMedia('(prefers-reduced-motion: reduce)').matches)

  useEffect(() => {
    camera.rotation.order = 'YXZ'
  }, [camera])

  // Em tela em pé, abre o campo de visão para a cena não ficar estreita
  useEffect(() => {
    camera.fov = emPe ? 84 : 70
    camera.updateProjectionMatrix()
  }, [camera, emPe])

  useEffect(() => {
    if (pausado || !entrou) teclas.current.clear()
  }, [pausado, entrou])

  useEffect(() => {
    function girar(dx, dy, sensibilidade) {
      const alvo = olhar.current
      alvo.giro -= dx * sensibilidade
      alvo.inclinacao = Math.min(1.2, Math.max(-1.2, alvo.inclinacao - dy * sensibilidade))
    }
    function pressionar(evento) {
      if (!TECLAS.includes(evento.code) || evento.target.closest?.('select, input, dialog')) return
      if (evento.code.startsWith('Arrow')) evento.preventDefault()
      teclas.current.add(evento.code)
    }
    const soltar = (evento) => teclas.current.delete(evento.code)
    const limpar = () => teclas.current.clear()
    function moverMouse(evento) {
      if (document.pointerLockElement === tela) girar(evento.movementX, evento.movementY, 0.0022)
    }
    // No toque, arrastar na cena gira a câmera
    let toque = null
    function tocar(evento) {
      if (evento.pointerType !== 'touch' || toque) return
      toque = { id: evento.pointerId, x: evento.clientX, y: evento.clientY }
    }
    function arrastar(evento) {
      if (toque?.id !== evento.pointerId) return
      girar(evento.clientX - toque.x, evento.clientY - toque.y, 0.005)
      toque.x = evento.clientX
      toque.y = evento.clientY
    }
    function largar(evento) {
      if (toque?.id === evento.pointerId) toque = null
    }

    window.addEventListener('keydown', pressionar)
    window.addEventListener('keyup', soltar)
    window.addEventListener('blur', limpar)
    document.addEventListener('mousemove', moverMouse)
    tela.addEventListener('pointerdown', tocar)
    window.addEventListener('pointermove', arrastar)
    window.addEventListener('pointerup', largar)
    window.addEventListener('pointercancel', largar)
    return () => {
      window.removeEventListener('keydown', pressionar)
      window.removeEventListener('keyup', soltar)
      window.removeEventListener('blur', limpar)
      document.removeEventListener('mousemove', moverMouse)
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

    if (!pausado) {
      if (aperta('ArrowLeft')) olhar.current.giro += GIRO_TECLADO * passo
      if (aperta('ArrowRight')) olhar.current.giro -= GIRO_TECLADO * passo

      let frente = (aperta('KeyW', 'ArrowUp') ? 1 : 0) - (aperta('KeyS', 'ArrowDown') ? 1 : 0)
      let lado = (aperta('KeyD') ? 1 : 0) - (aperta('KeyA') ? 1 : 0)
      frente += joystick.current.frente
      lado += joystick.current.lado
      const tamanho = Math.hypot(frente, lado)
      if (tamanho > 0.05) {
        // Na diagonal, a velocidade não soma
        const escala = 1 / Math.max(1, tamanho)
        const avanco = (aperta('ShiftLeft', 'ShiftRight') ? CORRIDA : VELOCIDADE) * passo * escala
        const seno = Math.sin(olhar.current.giro)
        const cosseno = Math.cos(olhar.current.giro)
        ponto.x += (-seno * frente + cosseno * lado) * avanco
        ponto.z += (-cosseno * frente - seno * lado) * avanco
        resolverColisao(ponto, MUNDO)
      }
    }

    // Pausado, a direção guardada não muda: é a que vale na volta de uma loja
    if (!pausado) ponto.giro = olhar.current.giro
    camera.position.set(ponto.x, ALTURA_OLHOS, ponto.z)
    camera.rotation.set(olhar.current.inclinacao, olhar.current.giro, 0)

    const proxima = FACHADAS.find((fachada) => {
      const [x, z] = porta(fachada)
      return Math.hypot(ponto.x - x, ponto.z - z) < ALCANCE_PORTA
    })
    const id = proxima?.id || null
    if (id !== perto.current) {
      perto.current = id
      aoAproximar(id)
    }
  })

  return null
}
