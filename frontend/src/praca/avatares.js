// Pessoas da praça. A foto é opcional: public/praca/avatares/<perfil>.png (quadrada).
// Quem é escolhido no início vira o personagem jogável; os demais ficam para os NPCs.
export const AVATARES = {
  fiel: { cor: '#9c3a1c' },
  explorador: { cor: '#1f5566' },
  cliente_mexicano: { cor: '#7a5a14' },
  cliente_indiano: { cor: '#8a2440' },
  visitante: { cor: '#4d5a4f' },
}

export const fotoDoAvatar = (perfil) => '/praca/avatares/' + perfil + '.png'

export const nomeDe = (pessoa) => pessoa.nome || 'Visitante'

export function montarElenco(pessoas, perfil) {
  return {
    jogador: pessoas.find((p) => p.perfil === perfil) || null,
    npcs: pessoas.filter((p) => p.perfil !== perfil),
  }
}
