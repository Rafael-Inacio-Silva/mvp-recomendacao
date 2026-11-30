import { useEffect } from 'react'
import { FONTE } from './layout'

const ARQUIVO = '/sons/fonte.mp3'
const VOLUME_MAXIMO = 0.55
// Volume cheio até um pouco além da borda da fonte; some de vez a esta distância do centro
const PERTO = FONTE.raio + 1.5
const LONGE = FONTE.raio + 7
// Tempo, em segundos, para o volume chegar perto do novo valor, sem estalo
const SUAVIDADE = 0.15
const GESTOS = ['pointerdown', 'touchend', 'keydown']

// Som da água, mais alto quanto mais perto a pessoa está da fonte.
// O volume passa por um GainNode: no Safari do celular, audio.volume não muda o som.
export function useSomDaFonte(posicao, ativo) {
  useEffect(() => {
    const Contexto = window.AudioContext || window.webkitAudioContext
    if (!ativo || !Contexto) return
    const contexto = new Contexto()
    const volume = contexto.createGain()
    volume.gain.value = 0
    volume.connect(contexto.destination)
    let fonte = null
    let quadro
    let encerrado = false

    // Sem o arquivo, ou se o navegador recusar, a praça segue em silêncio
    fetch(ARQUIVO)
      .then((resposta) => (resposta.ok ? resposta.arrayBuffer() : Promise.reject()))
      .then((dados) => contexto.decodeAudioData(dados))
      .then((audio) => {
        if (encerrado) return
        fonte = contexto.createBufferSource()
        fonte.buffer = audio
        fonte.loop = true
        fonte.connect(volume)
        fonte.start()
      })
      .catch(() => {})

    // O navegador só libera o som depois de um toque, clique ou tecla
    const destravar = () => {
      if (!document.hidden && contexto.state === 'suspended') contexto.resume().catch(() => {})
    }
    destravar()

    function atualizar() {
      const { x, z } = posicao.current
      const distancia = Math.hypot(x, z)
      const perto = Math.min(1, Math.max(0, (LONGE - distancia) / (LONGE - PERTO)))
      volume.gain.setTargetAtTime(VOLUME_MAXIMO * perto * perto, contexto.currentTime, SUAVIDADE)
      quadro = requestAnimationFrame(atualizar)
    }

    function visibilidade() {
      if (document.hidden) contexto.suspend().catch(() => {})
      else destravar()
    }

    quadro = requestAnimationFrame(atualizar)
    GESTOS.forEach((gesto) => window.addEventListener(gesto, destravar, { passive: true }))
    document.addEventListener('visibilitychange', visibilidade)
    return () => {
      encerrado = true
      cancelAnimationFrame(quadro)
      GESTOS.forEach((gesto) => window.removeEventListener(gesto, destravar))
      document.removeEventListener('visibilitychange', visibilidade)
      fonte?.stop()
      contexto.close().catch(() => {})
    }
  }, [posicao, ativo])
}
