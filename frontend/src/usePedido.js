import { usePerfil } from './perfil'
import { useConsulta } from './useConsulta'
import { useSessao } from './useSessao'

const vazio = () => []

// Carrinho da loja e as sugestões por associação para o que está nele
export function usePedido(loja, ativo) {
  const perfil = usePerfil()
  const [carrinho, setCarrinho] = useSessao('pratotech:pedido:' + perfil + ':' + loja, vazio)
  // Sugestões só para a loja aberta e com carrinho preenchido
  const caminho = ativo && carrinho.length ? 'lojas/' + loja + '/sugestoes' : ''
  const [sugestoes, repetirSugestoes] = useConsulta(caminho, JSON.stringify(carrinho))

  // Adiciona o item ou, se ele já estiver no carrinho, remove
  function alterar(item) {
    setCarrinho((itens) =>
      itens.includes(item) ? itens.filter((i) => i !== item) : [...itens, item],
    )
  }

  return { carrinho, alterar, sugestoes, repetirSugestoes }
}
