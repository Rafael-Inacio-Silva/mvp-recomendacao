# Relatório — Garfo Certo

Olá, Lucas! Este relatório mostra os dados que usamos, como o painel da praça é montado e o que a avaliação mostrou. As regras estão na [proposta](proposta.md), e os detalhes técnicos, na [arquitetura](../arquitetura.md).

## Os dados que usamos

| | |
|---|---|
| Pedidos | 1.299.045 em 4 semanas (26/10 a 22/11/2026) |
| Clientes | 200.000; mediana de 5 pedidos por cliente |
| Restaurantes | 3.325, em 35 culinárias e 11 bairros; 1.350 são unidades de 545 redes |
| Sem avaliação | 660 restaurantes (19,8%) |
| Repetição | 41% dos pedidos da última semana foram em restaurantes onde o cliente já tinha pedido |

Os pedidos foram contados pelo número do pedido, para que nenhum conte duas vezes. Como o cadastro não tem o número de avaliações, a nota ponderada usa o número de pedidos de cada restaurante no lugar dele.

## Como o painel é montado

Cada cliente recebe até 10 restaurantes, em três grupos:

| Grupo | Quem entra | O que pesa (60 pontos) |
|---|---|---|
| Peça de novo (até 4) | restaurantes onde ele já pediu | quantas vezes ele pediu ali |
| Você pode gostar (até 4) | restaurantes novos para ele, com pelo menos 5 clientes, fora das redes em que ele já pediu | o quanto o restaurante se parece com os que ele já pede, pelo comportamento dos outros clientes |
| Populares na sua região (até 2) | restaurantes do bairro | os pedidos feitos no bairro |

Os outros 40 pontos vêm da **nota ponderada**: com poucos pedidos, a nota fica perto da média da cidade (4,65); com muitos, perto da nota real. Um restaurante com nota 5,0 e um pedido só fica com 4,65, e um com 4,85 e milhares de pedidos fica com 4,84.

Exemplo da Tatiane M., cliente de Liberdade com 14 pedidos em 13 restaurantes:

| Grupo | Restaurante | Motivo | Pontos |
|---|---|---|---|
| Peça de novo | Frappê do Dia – Liberdade | Você já fez 2 pedidos aqui | 60,0 + 38,4 = 98,4 |
| Você pode gostar | Mocotó da Madrinha – Liberdade | Quem pede em Casa da Marguerita – Liberdade 1 também pede aqui | 60,0 + 38,4 = 98,4 |
| Populares na sua região | Casa da Marguerita – Liberdade 1 | 1.332 pedidos feitos em Liberdade | 60,0 + 37,6 = 97,6 |

Quem ainda não fez pedidos recebe só os 2 populares do bairro.

## A recomendação funciona?

Montamos o painel com as 3 primeiras semanas e conferimos a última: para 3.000 clientes sorteados, verificamos se algum restaurante em que eles pediram na última semana estava no painel.

| Forma de recomendar | Clientes com acerto |
|---|---|
| 10 mais pedidos da cidade, iguais para todos | 4,3% |
| 10 mais pedidos do bairro do cliente | 13,1% |
| **Painel da praça (item-item)** | **51,9%** |
| Painel da praça (user-user) | 50,8% |

O painel personalizado acerta **4 vezes mais** que os populares do bairro e 12 vezes mais que a lista igual para todos.

**Peça de novo.** Entre os 1.578 clientes que voltaram a um restaurante na última semana, 90% encontraram esse restaurante no grupo. Considerando só os 719 que já tinham pedido em mais de 4 lugares, em que o grupo precisa escolher, o acerto é de 79%.

**Você pode gostar.** É a parte mais difícil: adivinhar um restaurante onde o cliente nunca pediu. Entre os 2.207 clientes que experimentaram um restaurante novo:

| Forma de sugerir 4 restaurantes novos | Acerto |
|---|---|
| 4 mais pedidos do bairro que ele ainda não visitou | 4,0% |
| User-user (clientes com histórico parecido) | 3,4% |
| **Item-item (quem pede no A também pede no B)** | **6,4%** |

O item-item acerta 60% mais que os populares do bairro e quase o dobro do user-user, por isso é o método usado no painel. O user-user perde porque a maioria dos clientes tem poucos pedidos, e com isso fica difícil achar clientes realmente parecidos. Já os restaurantes têm muitos clientes, e a semelhança entre eles é mais estável.

**A nota.** Com ou sem os 40 pontos da avaliação, o acerto fica praticamente igual (51,9% e 51,8%). Ou seja, a nota ponderada organiza a ordem dentro de cada grupo, com segurança contra notas altas com poucos pedidos, sem atrapalhar o acerto.

## O que aprendemos

- **Ajustes encontrados ao conferir os painéis:**
  1. “Você pode gostar” chegou a sugerir outra unidade de uma rede em que o cliente já pedia, e isso não é um restaurante novo. Essas unidades saíram do grupo.
  2. Na primeira versão dos populares, um restaurante de outro bairro aparecia como popular em Moema, porque muitos pedidos de Moema vão para outros bairros. O grupo passou a ter só restaurantes do bairro.
- **Limites desta versão:**
  - o cadastro não tem o número de avaliações;
  - o histórico é de 4 semanas;
  - o painel não usa o horário do pedido nem a distância real.
- **Próximos passos:**
  - um modelo supervisionado, que aprenda os pesos com os pedidos e use o horário;
  - o número de avaliações;
  - um teste A/B na praça.
