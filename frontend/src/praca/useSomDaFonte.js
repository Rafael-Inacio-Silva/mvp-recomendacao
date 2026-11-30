import { useEffect } from 'react'
import { FONTE } from './layout'

const ARQUIVO = '/sons/fonte.mp3'
const VOLUME_MAXIMO = 0.55
// Volume cheio até um pouco além da borda da fonte; some de vez a esta distância do centro
const PERTO = FONTE.raio + 1.5
const LONGE = FONTE.raio + 7

// Som da água, mais alto quanto mais perto a pessoa está da fonte
export function useSomDaFonte(posicao, ativo) {
  useEffect(() => {
    if (!ativo) return
    const som = new Audio(ARQUIVO)
    som.loop = true
    som.volume = 0
    let quadro
    let tocando = false

    function tocar() {
      if (tocando || document.hidden) return
      tocando = true
      // Sem o arquivo, ou se o navegador recusar, a praça segue em silêncio
      som.play().catch(() => (tocando = false))
    }

    function atualizar() {
      const { x, z } = posicao.current
      const distancia = Math.hypot(x, z)
      const perto = Math.min(1, Math.max(0, (LONGE - distancia) / (LONGE - PERTO)))
      const alvo = VOLUME_MAXIMO * perto * perto
      // Muda aos poucos, para não dar estalo
      som.volume += (alvo - som.volume) * 0.08
      if (alvo > 0.001) tocar()
      else if (tocando && som.volume < 0.002) {
        som.pause()
        tocando = false
      }
      quadro = requestAnimationFrame(atualizar)
    }

    function visibilidade() {
      if (document.hidden) {
        som.pause()
        tocando = false
      }
    }

    quadro = requestAnimationFrame(atualizar)
    document.addEventListener('visibilitychange', visibilidade)
    return () => {
      cancelAnimationFrame(quadro)
      document.removeEventListener('visibilitychange', visibilidade)
      som.pause()
      som.src = ''
    }
  }, [posicao, ativo])
}
