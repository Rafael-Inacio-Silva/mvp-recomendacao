// Medidas compartilhadas entre a pedra e a água da fonte, em metros
export const BACIA = {
  giro: Math.PI / 8, // deixa uma face do octógono de frente para cada fachada
  interno: 1.99,
  nivel: 0.84,
  friso: { raio: 2.218, base: 0.33, topo: 0.79 },
}

export const COLUNA = { base: 0.36 }

// Taça grande e taça pequena: topo, lábio de pedra e nível da água
export const TACAS = [
  { altura: 1.79, labio: 0.925, tubo: 0.03, nivel: 1.797, agua: 0.915 },
  { altura: 2.412, labio: 0.365, tubo: 0.022, nivel: 2.418, agua: 0.358 },
]
