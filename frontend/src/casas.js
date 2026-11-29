// Textos e imagens de cada loja usados nos totens
export const casas = {
  mexicano: {
    nome: 'Sabor na Mesa',
    cozinha: 'Cozinha mexicana',
    avatar: 'lupe',
    perguntas: [
      'O bowl vegetariano é picante?',
      'O que costuma sair junto com nachos?',
      'Qual é o horário da casa?',
    ],
  },
  indiano: {
    nome: 'Casa Masala',
    cozinha: 'Cozinha indiana',
    avatar: null,
    perguntas: [
      'O que tem no arroz pilau?',
      'O que costuma sair junto com o naan simples?',
      'Qual é o horário da casa?',
    ],
  },
}

// Nome do arquivo da foto: sem acentos, minúsculo e com hífens ("Água Mineral" → agua-mineral.webp)
export function fotoProduto(loja, item) {
  const nome = item
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return '/imagens/produtos/' + loja + '/' + nome + '.webp'
}

export const foto = (nome) => '/imagens/' + nome + '.jpg'
