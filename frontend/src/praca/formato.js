// Números no formato brasileiro, sem arredondar o que a API devolve
export const numero = (valor, casas = 1) =>
  valor.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: 4 })

export const data = (texto) =>
  /^\d{4}-\d{2}-\d{2}$/.test(texto) ? texto.split('-').reverse().join('/') : texto
