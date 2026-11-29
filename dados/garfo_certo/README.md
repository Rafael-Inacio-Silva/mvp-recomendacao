# Base fictícia de pedidos — Garfo Certo (São Paulo)

**Esta base é fictícia.** Ela serve para demonstrar técnicas de recomendação de restaurantes a partir do histórico de pedidos, e não representa restaurantes, clientes ou pedidos reais de São Paulo.

## De onde vem

O **comportamento** dos pedidos (quem pediu, em qual restaurante, quando e quantas vezes) vem do *Takeout Recommendation Dataset* (TRD), com pedidos do app Meituan Takeout em Pequim, de 1 a 28 de março de 2021:

> Liu, Yijian. *Takeout Recommendation Dataset (TRD) from Meituan Takeout app*. Zenodo, 2023. DOI [10.5281/zenodo.8025855](https://doi.org/10.5281/zenodo.8025855). Licença [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

Na base original, os nomes de restaurantes vêm codificados e as categorias são números. Por isso, os rótulos abaixo foram criados para a demonstração.

## O que é real e o que é fictício

| Dado | Origem |
|---|---|
| Pedidos, clientes e restaurantes (as ligações entre eles) | real, da base original, com identificadores novos |
| Nota do restaurante | real; nota 0 virou “sem avaliação” |
| Semana de treino e semana de teste | real, a mesma divisão da base original |
| Faixa de valor do pedido | real, com o valor em yuan lido como reais |
| Faixa de preço do restaurante (1 a 5) | calculada: a mediana das faixas de valor dos pedidos dele |
| Bairros | fictícios: as 11 áreas originais viraram bairros de São Paulo, na ordem do volume de pedidos |
| Culinárias | fictícias: distribuídas na proporção das culinárias de São Paulo no catálogo real do Kaggle de fevereiro de 2021 (`culinarias_sao_paulo.csv`), com a mesma culinária para restaurantes da mesma categoria original e da mesma rede |
| Nomes de restaurantes | fictícios: gerados por LLM e conferidos para não repetir, não usar nomes de bairros e não coincidir com nenhum restaurante do catálogo real do Kaggle (conferência feita na geração) |
| Lojas do projeto | o restaurante 125 representa a Sabor na Mesa (Mexicana) e o 733, a Casa Masala (Indiana). A indiana de mais pedidos não tinha avaliação, então a identidade (nome, culinária e loja) foi trocada com um restaurante avaliado, fora de rede, de volume de pedidos igual ao da Sabor na Mesa; nota, bairro e pedidos continuam com o restaurante |
| Nomes de clientes | fictícios: nome e inicial sorteados |
| Datas | fictícias: as 4 semanas viraram 26/10 a 22/11/2026, com os mesmos dias da semana e 1 hora a mais no horário |

A base não tem o número de avaliações de cada restaurante. Onde ele seria usado (nota ponderada), o número de pedidos o substitui.

## Arquivos

| Arquivo | Conteúdo |
|---|---|
| `restaurantes.csv` | `id_restaurante`, `nome`, `rede`, `culinaria`, `bairro`, `nota`, `faixa_preco`, `loja` (preenchida só nas lojas do MVP) |
| `clientes.csv` | `id_cliente`, `nome`, `bairro` (o bairro mais comum nos pedidos dele) |
| `pedidos.csv.gz` | `id_pedido`, `id_cliente`, `id_restaurante`, `data_hora`, `bairro`, `faixa_valor` (só no treino), `conjunto` (`treino` ou `teste`) |
| `nomes_ficticios.csv` | nomes gerados por culinária, guardados para que o LLM seja chamado uma vez só |
| `culinarias_sao_paulo.csv` | restaurantes por culinária em São Paulo no catálogo real do Kaggle, usados como proporção de referência |

## Como gerar de novo

1. Baixe de [zenodo.org/records/8025855](https://zenodo.org/records/8025855) os arquivos `pois.txt`, `orders_train.txt`, `orders_test_poi.txt` e `orders_poi_test_label.txt` e coloque-os em `dados/meituan/` (fora do git).
2. Rode `python preparar_base_ficticia.py`.

Com `nomes_ficticios.csv` salvo, o resultado é sempre o mesmo e o LLM não é chamado. Se faltarem nomes, o LLM é chamado só para eles; para que sejam comparados também com restaurantes reais, coloque o catálogo do Kaggle em `dados/restaurante/restaurants.csv` (fora do git).
