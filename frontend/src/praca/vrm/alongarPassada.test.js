import { Quaternion, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { ampliarGiros } from './alongarPassada'

const emX = (angulo) => new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), angulo).toArray()

describe('ampliarGiros', () => {
  it('multiplica o balanço em torno da posição média', () => {
    const saida = ampliarGiros(Float32Array.from([...emX(0.1), ...emX(0.5)]), 1.5)
    const angulo = (i) => 2 * Math.atan2(saida[i * 4], saida[i * 4 + 3])
    expect(angulo(0)).toBeCloseTo(0, 5)
    expect(angulo(1)).toBeCloseTo(0.6, 5)
  })

  it('com fator 1 mantém os giros', () => {
    const valores = Float32Array.from([...emX(-0.3), ...emX(0.4)])
    ampliarGiros(valores, 1).forEach((v, i) => expect(v).toBeCloseTo(valores[i], 5))
  })
})
