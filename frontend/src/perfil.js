import { useSyncExternalStore } from 'react'
import { gravarSessao, lerSessao } from './api'

// Quem está usando a praça. O pedido e a conversa são guardados por pessoa
const CHAVE = 'garfo:perfil'
const ouvintes = new Set()
let atual = lerSessao(CHAVE, 'visitante')
// Só vale até a página ser recarregada: depois disso, a praça pergunta de novo quem é
let escolhido = false

export const jaEscolheu = () => escolhido
export const perfilAtual = () => atual

export function escolherPerfil(perfil) {
  atual = perfil
  escolhido = true
  gravarSessao(CHAVE, perfil)
  ouvintes.forEach((ouvinte) => ouvinte())
}

function assinar(ouvinte) {
  ouvintes.add(ouvinte)
  return () => ouvintes.delete(ouvinte)
}

export const usePerfil = () => useSyncExternalStore(assinar, perfilAtual)
