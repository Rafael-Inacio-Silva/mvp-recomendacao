import { numero } from './formato'

// Cupons sem loja valem em qualquer restaurante
function seloDaLoja(cupons, loja) {
  const tem = cupons.some((c) => !c.loja || c.loja === loja)
  return { selo: tem ? 'Cupom' : 'Sem cupom', destaque: tem }
}

const textoDaNota = (nota) => (nota == null ? 'Sem nota' : numero(nota))

// Conteúdo das placas das lojas e do clube
export function montarPlacas(lojas, recomendacoes, cupons) {
  const cartoes = (recomendacoes?.grupos || []).flatMap((g) => g.restaurantes)
  // O Shopping não tem placa: ele não é um restaurante e não tem nota própria
  const placas = {}

  for (const id of ['mexicano', 'indiano']) {
    const loja = lojas?.find((l) => l.loja === id)
    const indicada = cartoes.find((c) => c.loja === id)
    const nota = loja ? loja.nota_media : indicada?.nota_media
    placas[id] = {
      nota: lojas || indicada ? textoDaNota(nota) : '…',
      // A base não tem a quantidade de avaliações; o número é o de pedidos
      detalhe: loja?.pedidos ? numero(loja.pedidos, 0) + ' pedidos' : '',
      ...seloDaLoja(cupons, id),
    }
  }

  placas.clube = {
    nota: 'Clube',
    detalhe: '',
    selo: cupons.length ? cupons.length + (cupons.length > 1 ? ' cupons' : ' cupom') : 'Em breve',
    destaque: cupons.length > 0,
  }
  return placas
}
