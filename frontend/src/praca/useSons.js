import { useEffect } from 'react'
import { FONTE, POMBOS } from './layout'

// Sons em laço, somados. Os que têm centro ficam mais altos quanto mais perto a pessoa está:
// volume cheio até "perto" e nenhum a partir de "longe", em metros do centro
const SONS = [
  { arquivo: '/sons/ambiente.mp3', volume: 0.3 },
  {
    arquivo: '/sons/fonte.mp3',
    volume: 0.55,
    centro: { x: 0, z: 0 },
    perto: FONTE.raio + 1.5,
    longe: FONTE.raio + 7,
  },
  {
    arquivo: '/sons/pombos.mp3',
    volume: 0.6,
    centro: POMBOS,
    perto: POMBOS.raio + 1,
    longe: POMBOS.raio + 6,
  },
]
// Tempo, em segundos, para o volume chegar perto do novo valor, sem estalo
const SUAVIDADE = 0.15
const GESTOS = ['pointerdown', 'touchend', 'keydown']

function volumeNaPosicao(som, { x, z }) {
  if (!som.centro) return som.volume
  const distancia = Math.hypot(x - som.centro.x, z - som.centro.z)
  const perto = Math.min(1, Math.max(0, (som.longe - distancia) / (som.longe - som.perto)))
  return som.volume * perto * perto
}

// Sons da praça. O volume passa por um GainNode: no Safari do celular, audio.volume não muda o som.
export function useSons(posicao, ativo) {
  useEffect(() => {
    const Contexto = window.AudioContext || window.webkitAudioContext
    if (!ativo || !Contexto) return
    const contexto = new Contexto()
    const fontes = []
    let quadro
    let encerrado = false

    const canais = SONS.map((som) => {
      const ganho = contexto.createGain()
      ganho.gain.value = 0
      ganho.connect(contexto.destination)
      // Sem o arquivo, ou se o navegador recusar, a praça segue sem esse som
      fetch(som.arquivo)
        .then((resposta) => (resposta.ok ? resposta.arrayBuffer() : Promise.reject()))
        .then((dados) => contexto.decodeAudioData(dados))
        .then((audio) => {
          if (encerrado) return
          const fonte = contexto.createBufferSource()
          fonte.buffer = audio
          fonte.loop = true
          fonte.connect(ganho)
          fonte.start()
          fontes.push(fonte)
        })
        .catch(() => {})
      return { som, ganho }
    })

    // O navegador só libera o som depois de um toque, clique ou tecla
    const destravar = () => {
      if (!document.hidden && contexto.state === 'suspended') contexto.resume().catch(() => {})
    }
    destravar()

    function atualizar() {
      for (const { som, ganho } of canais) {
        ganho.gain.setTargetAtTime(
          volumeNaPosicao(som, posicao.current),
          contexto.currentTime,
          SUAVIDADE,
        )
      }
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
      fontes.forEach((fonte) => fonte.stop())
      contexto.close().catch(() => {})
    }
  }, [posicao, ativo])
}
