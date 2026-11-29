import { useCallback, useSyncExternalStore } from 'react'
import { gravarSessao, lerSessao } from './api'

// Valores guardados na sessão da aba e compartilhados por todas as telas que usam a mesma chave
const valores = new Map()
const ouvintes = new Set()

function assinar(ouvinte) {
  ouvintes.add(ouvinte)
  return () => ouvintes.delete(ouvinte)
}

function ler(chave, criar) {
  if (!valores.has(chave)) {
    const valor = lerSessao(chave, null) || criar()
    valores.set(chave, valor)
    gravarSessao(chave, valor)
  }
  return valores.get(chave)
}

export function useSessao(chave, criar) {
  const valor = useSyncExternalStore(assinar, () => ler(chave, criar))
  // Aceita o valor novo ou uma função que parte do atual
  const alterar = useCallback(
    (novo) => {
      const proximo = typeof novo === 'function' ? novo(ler(chave, criar)) : novo
      valores.set(chave, proximo)
      gravarSessao(chave, proximo)
      ouvintes.forEach((ouvinte) => ouvinte())
    },
    [chave, criar],
  )
  return [valor, alterar]
}
