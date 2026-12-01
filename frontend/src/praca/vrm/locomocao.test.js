import { describe, expect, it } from 'vitest'
import {
  analisarPassada,
  aproximarVelocidade,
  avancarFase,
  distanciaPorCiclo,
  normalizarAngulo,
  pesosDaLocomocao,
  preencherLacunas,
  tempoDoClipe,
} from './locomocao'

const andar = { velocidade: 1.5, distanciaPorCiclo: 1.5 }
const correr = { velocidade: 3, distanciaPorCiclo: 2.1 }

describe('ângulos e velocidade', () => {
  it('normaliza para [-PI, PI)', () => {
    expect(normalizarAngulo(3 * Math.PI)).toBeCloseTo(-Math.PI)
    expect(normalizarAngulo(-Math.PI / 2 - 2 * Math.PI)).toBeCloseTo(-Math.PI / 2)
  })

  it('acelera e freia com limites próprios', () => {
    expect(aproximarVelocidade(0, 2, 4, 6, 0.1)).toBeCloseTo(0.4)
    expect(aproximarVelocidade(2, 0, 4, 6, 0.1)).toBeCloseTo(1.4)
    expect(aproximarVelocidade(1.9, 2, 4, 6, 0.1)).toBe(2)
  })
})

describe('pesos das animações', () => {
  it.each([0, 0.4, 1.5, 2.2, 3, 5])('somam 1 na velocidade %s', (v) => {
    const p = pesosDaLocomocao(v, andar.velocidade, correr.velocidade)
    expect(p.parado + p.andar + p.correr).toBeCloseTo(1)
  })

  it('usa só o andar na velocidade natural de andar', () => {
    expect(pesosDaLocomocao(1.5, 1.5, 3)).toEqual({ parado: 0, andar: 1, correr: 0 })
  })

  it('mistura andar e correr entre as velocidades naturais', () => {
    const p = pesosDaLocomocao(2.25, 1.5, 3)
    expect(p.andar).toBeCloseTo(0.5)
    expect(p.correr).toBeCloseTo(0.5)
  })
})

describe('fase do passo', () => {
  it('fecha um ciclo ao percorrer a distância do ciclo', () => {
    let fase = 0
    for (let i = 0; i < 100; i++) fase = avancarFase(fase, 1.5, 1.5, 0.01)
    expect(fase).toBeCloseTo(0, 5)
  })

  it('interpola a distância do ciclo entre andar e correr', () => {
    expect(distanciaPorCiclo(0.5, andar, correr)).toBe(1.5)
    expect(distanciaPorCiclo(2.25, andar, correr)).toBeCloseTo(1.8)
    expect(distanciaPorCiclo(4, andar, correr)).toBe(2.1)
  })

  it('converte a fase em tempo do clipe com deslocamento', () => {
    expect(tempoDoClipe(0.5, 0.25, 2)).toBeCloseTo(1.5)
    expect(tempoDoClipe(0.9, 0.25, 2)).toBeCloseTo(0.3)
  })
})

describe('análise da passada', () => {
  // O pé de apoio recua na velocidade pedida enquanto o outro avança no ar
  function ciclo(velocidade, duracao, passos = 60) {
    const amostras = []
    for (let i = 0; i < passos; i++) {
      const t = (duracao * i) / passos
      const metade = t < duracao / 2
      const local = (t % (duracao / 2)) / (duracao / 2)
      const apoio = 0.3 - velocidade * local * (duracao / 2)
      const balanco = -0.3 + 0.6 * local
      const esquerdo = metade ? { y: 0, z: apoio } : { y: 0.1, z: balanco }
      const direito = metade ? { y: 0.1, z: balanco } : { y: 0, z: apoio }
      amostras.push({ t, esquerdo, direito })
    }
    return amostras
  }

  it('mede a velocidade do pé de apoio', () => {
    const passada = analisarPassada(ciclo(1.2, 1), 1)
    expect(passada.velocidade).toBeCloseTo(1.2, 5)
    expect(passada.distanciaPorCiclo).toBeCloseTo(1.2, 5)
  })

  it('mantém o embalo na fase de voo da corrida', () => {
    const amostras = ciclo(1.2, 1).map((a, i) =>
      i % 30 < 6
        ? { ...a, esquerdo: { ...a.esquerdo, y: 0.2 }, direito: { ...a.direito, y: 0.2 } }
        : a,
    )
    expect(analisarPassada(amostras, 1, { suavizacao: 0 }).velocidade).toBeCloseTo(1.2, 5)
  })

  it('acha o contato do pé esquerdo à frente', () => {
    expect(analisarPassada(ciclo(1.2, 1), 1).deslocamento).toBeCloseTo(0, 5)
  })
})

describe('preencherLacunas', () => {
  it('interpola, inclusive passando pelo fim do ciclo', () => {
    const cheio = preencherLacunas([null, 2, null, 4, null])
    ;[8 / 3, 2, 3, 4, 10 / 3].forEach((v, i) => expect(cheio[i]).toBeCloseTo(v))
  })

  it('zera quando não há valores conhecidos', () => {
    expect(preencherLacunas([null, null])).toEqual([0, 0])
  })
})
