import { numero } from './formato'

// Cupons sem loja valem em qualquer restaurante
function seloDaLoja(cupons, loja) {
  const tem = cupons.some((c) => !c.loja || c.loja === loja)
  return { selo: tem ? 'Cupom' : 'Sem cupom', destaque: tem }
}

const textoDaNota = (nota) => (nota == null ? 'Sem nota' : numero(nota))

// Conteúdo das placas das quatro fachadas
export function montarPlacas(lojas, recomendacoes, cupons) {
  const cartoes = (recomendacoes?.grupos || []).flatMap((g) => g.restaurantes)
  const placas = {}

  for (const id of ['mexicano', 'indiano']) {
    const loja = lojas?.find((l) => l.loja === id)
    const indicada = cartoes.find((c) => c.loja === id)
    const nota = loja ? loja.nota_media : indicada?.nota_media
    placas[id] = {
      nota: lojas || indicada ? textoDaNota(nota) : '…',
      detalhe: '',
      ...seloDaLoja(cupons, id),
    }
  }

  // Shopping: melhor nota entre as indicações que não são as duas lojas
  const demais = cartoes.filter((c) => !c.loja)
  const notas = demais.map((c) => c.nota_media).filter((n) => n != null)
  placas.shopping = {
    nota: notas.length ? numero(Math.max(...notas)) : '…',
    detalhe: notas.length ? demais.length + (demais.length > 1 ? ' indicações' : ' indicação') : '',
    selo: cupons.some((c) => !c.loja) ? 'Cupom' : 'Sem cupom',
    destaque: cupons.some((c) => !c.loja),
  }

  placas.clube = {
    nota: 'Clube',
    detalhe: '',
    selo: cupons.length ? cupons.length + (cupons.length > 1 ? ' cupons' : ' cupom') : 'Em breve',
    destaque: cupons.length > 0,
  }
  return placas
}
