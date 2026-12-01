# Proposta — MVP de recomendação personalizada de restaurantes

**Cliente:** FoodVille (área de produto)
**Fornecedor:** Equipe de tecnologia da FoodVille
**Referência:** [solicitação](solicitacao-cliente.md)
**Resultado:** [relatório do MVP](relatorio.md)

## 1. Propósito

> Proposta da primeira etapa, a recomendação. A praça em 3D, tratada aqui como segunda etapa, foi construída depois e está descrita no [README](../../README.md#praça-virtual).

Este documento apresenta a proposta da equipe de tecnologia para a recomendação personalizada de restaurantes da praça virtual da FoodVille. A partir do histórico de pedidos, o sistema monta para cada cliente um painel com três grupos: **Peça de novo**, **Você pode gostar** e **Populares na sua região**, cada um já ordenado e com a explicação de cada restaurante.

O objetivo de negócio é facilitar a escolha de quem já tem restaurantes preferidos e, ao mesmo tempo, levar o cliente a descobrir restaurantes novos.

## 2. Escopo

**O sistema faz:**

- recebe o cliente (ou um visitante sem histórico) e o bairro;
- devolve até 4 restaurantes em “Peça de novo”, até 4 em “Você pode gostar” e até 2 em “Populares na sua região”;
- mostra, para cada restaurante, a nota média, a nota ponderada, os pontos de cada parte do cálculo e um motivo curto;
- informa quais restaurantes são as lojas da Sabor na Mesa e da Casa Masala, para que as fachadas da praça abram o cardápio delas;
- mede o acerto da recomendação com a última semana de pedidos.

**O sistema não faz:**

- a praça, o mapa e o avatar, que ficam para a segunda etapa;
- login, pagamento ou entrega;
- uso de horário, distância real ou feedback explícito do cliente;
- publicação em produção.

## 3. Descrição do sistema

A FoodVille enviou 4 semanas de pedidos de São Paulo:

| Indicador | Valor |
|---|---|
| Pedidos | 1.299.045, de 26/10 a 22/11/2026 (3 semanas para treino e a última para teste) |
| Clientes | 200.000; 160.809 com 3 pedidos ou mais; mediana de 5 pedidos por cliente |
| Restaurantes | 3.325 com pedidos, em 35 culinárias; 1.350 são unidades de 545 redes |
| Bairros | 11 |
| Avaliação | nota média de 1 a 5; 660 restaurantes (19,8%) sem avaliação; média dos avaliados 4,65 |
| Repetição | 41% dos pedidos da semana de teste foram em restaurantes onde o cliente já tinha pedido |

Cada linha de `pedidos.csv.gz` é um pedido, e os pedidos são contados pelo número (`id_pedido`), para que um pedido nunca conte duas vezes.

Pontos de atenção:

- **O cadastro não tem o número de avaliações.** No lugar dele, a nota ponderada usa o número de pedidos do restaurante (RN-P05). A limitação aparece na resposta da API.
- **Nota 0 significa “sem avaliação”.** Esses restaurantes aparecem como “sem avaliação” e entram no cálculo com um valor de referência (RN-P05).
- **Bairro do pedido e bairro do restaurante são diferentes.** Só 46% dos pedidos são feitos no bairro do próprio restaurante. “Na sua região” usa os dois: entram os **restaurantes localizados no bairro**, contando só os **pedidos feitos nesse bairro**. Assim, o cliente de Moema não recebe como popular da região um restaurante de outro bairro.

## 4. Requisitos funcionais

| RF | Descrição | Prioridade |
|---|---|---|
| RF-P01 | O sistema deve listar os bairros atendidos. | Alta |
| RF-P02 | O sistema deve recomendar restaurantes para um cliente e um bairro, nos três grupos. | Alta |
| RF-P03 | O sistema deve recomendar só “Populares na sua região” para um visitante sem histórico. | Alta |
| RF-P04 | O sistema deve devolver, para cada restaurante, a nota média, a nota ponderada, os pontos de cada parte e o motivo. | Alta |
| RF-P05 | O sistema deve indicar qual método sustentou cada sugestão de “Você pode gostar”. | Alta |
| RF-P06 | O sistema deve identificar as lojas da Sabor na Mesa e da Casa Masala e o caminho do cardápio de cada uma. | Alta |
| RF-P07 | O sistema deve oferecer clientes de exemplo para testar a praça. | Média |

## 5. Requisitos não funcionais

| RNF | Tipo | Descrição |
|---|---|---|
| RNF-P01 | Desempenho | A recomendação deve sair em até 1 segundo, com a API executada localmente. |
| RNF-P02 | Explicabilidade | Todo motivo exibido deve vir dos dados: “Você já fez 3 pedidos aqui” só aparece com 3 pedidos distintos do cliente no restaurante. |
| RNF-P03 | Manutenibilidade | As regras RN-P01 a RN-P07 devem ter testes automatizados. |
| RNF-P04 | Transparência | A resposta deve trazer os parâmetros da nota ponderada e as limitações dos dados. |

## 6. Regras de negócio

| RN | Descrição | RF |
|---|---|---|
| RN-P01 | **Peça de novo:** restaurantes onde o cliente já fez pelo menos um pedido. O sinal é a frequência: pedidos do cliente no restaurante ÷ maior número de pedidos dele num mesmo restaurante. Até 4. | RF-P02 |
| RN-P02 | **Você pode gostar:** restaurantes onde o cliente nunca pediu, com pelo menos 5 clientes diferentes no histórico e fora das redes em que ele já pediu (outra unidade da mesma rede não é um restaurante novo). O sinal é a afinidade, calculada por um destes métodos, informado em cada sugestão: **item-item** (a maior semelhança entre o restaurante e algum restaurante do histórico do cliente: “quem pede no A também pede no B”) ou **user-user** (entre os 50 clientes com histórico mais parecido, a parte da semelhança que vem dos que pediram no restaurante). A afinidade é dividida pela maior afinidade entre os candidatos do cliente. Até 4. | RF-P02, RF-P05 |
| RN-P03 | **Populares na sua região:** restaurantes localizados no bairro informado, pelos pedidos distintos feitos nesse bairro. O sinal é a popularidade: pedidos do restaurante no bairro ÷ os do mais pedido do bairro. Até 2. Para o visitante sem histórico, é o único grupo. | RF-P02, RF-P03 |
| RN-P04 | **Pontuação:** 60 pontos para o sinal do grupo e 40 para a avaliação: `60 × sinal + 40 × nota ponderada ÷ 5`. Os dois componentes estão na escala de 0 a 1 antes de somar. Os pontos são arredondados para uma casa, e o total é a soma dos pontos exibidos. Dentro de cada grupo, a ordem é pelo total, com desempate pela nota ponderada. | RF-P04 |
| RN-P05 | **Nota ponderada (estilo IMDb):** `(v × R + m × C) ÷ (v + m)`, em que R é a nota média do restaurante, v é o número de pedidos distintos dele (no lugar do número de avaliações), C é a média das notas dos restaurantes avaliados e m é a mediana de pedidos por restaurante, que controla o peso de C. Restaurante sem avaliação fica com nota média vazia e nota ponderada igual ao 1º quartil das notas da cidade. | RF-P04 |
| RN-P06 | Um restaurante aparece em um grupo só. Quando ele cabe em mais de um, fica no primeiro, na ordem Peça de novo, Você pode gostar, Populares. Se houver poucos candidatos, o grupo vem com os que existirem. | RF-P02 |
| RN-P07 | A entrada é validada antes da recomendação: `id_cliente` inteiro de um cliente existente ou nulo (visitante) e `bairro` de um dos 11 bairros. Sem bairro, vale o bairro mais comum nos pedidos do cliente; o visitante precisa informar o bairro. Uma entrada inválida recebe a lista de erros, sem recomendações. | RF-P02 |

## 7. Abordagem

O sistema separa o problema em duas partes, como os sistemas de recomendação em produção: **quem pode ser recomendado** (os candidatos de cada grupo) e **em que ordem** (a pontuação).

**Candidatos.**

- **Peça de novo** usa o próprio histórico do cliente. Em delivery, repetir é comum: 41% dos pedidos da semana de teste foram em restaurantes já visitados.
- **Você pode gostar** usa **filtragem colaborativa**, que aprende com o comportamento de todos os clientes, sem precisar descrever os restaurantes. Os pedidos viram uma tabela de clientes × restaurantes, com 1 quando o cliente pediu no restaurante. No **item-item**, dois restaurantes são parecidos quando os mesmos clientes pedem nos dois (cosseno entre as colunas). No **user-user**, dois clientes são parecidos quando pedem nos mesmos restaurantes (cosseno entre as linhas). Os dois métodos são medidos, e a API usa o que acertar mais.
- **Populares na sua região** não depende do histórico, por isso também atende quem nunca pediu.

**Ordem.** A pontuação junta o motivo do grupo com a avaliação. A nota ponderada no estilo IMDb impede que um restaurante com 5,0 e um pedido só passe na frente de um 4,8 com milhares de pedidos: com poucos pedidos, a nota fica perto da média da cidade; com muitos, perto da nota real.

**Por que essa abordagem.** É a recomendação personalizada mais simples que usa o histórico, é explicável (cada sugestão tem um motivo verificável) e cria a base para um modelo supervisionado numa próxima fase, com as mesmas colunas.

## 8. Critérios de avaliação

A recomendação é montada com as 3 primeiras semanas, e a última semana serve de teste: para cada cliente, verificamos se algum restaurante em que ele pediu na semana de teste estava entre os 10 recomendados.

- **Acerto no painel (top 10):** comparado com mostrar a todos os 10 mais pedidos da cidade e os 10 mais pedidos do bairro.
- **Você pode gostar:** acerto entre os pedidos em restaurantes novos para o cliente, comparando item-item, user-user e os populares que ele ainda não visitou.
- **Peça de novo:** acerto entre os pedidos em restaurantes já visitados.

**Depois de publicar (fase futura).** Cliques no painel, pedidos a partir da recomendação e pedidos em restaurantes novos, com teste A/B.

## 9. Prazo estimado

Uma semana e meia (8 dias úteis):

| Etapa | Dias | Resultado para a FoodVille |
|---|---|---|
| Análise dos dados | 1 | histórico conferido e regras de contagem definidas |
| Grupos e pontuação | 2 | três grupos com pontos e motivos |
| Avaliação | 2 | comparação dos métodos com a semana de teste |
| API | 1 | rotas da praça e ligação com as lojas |
| Testes e documentação | 1 | percursos validados e relatório |
| Revisão com o cliente | 1 | ajustes e apresentação |

## 10. Riscos

| Risco | Como tratar |
|---|---|
| Sem o número de avaliações | número de pedidos no lugar dele (RN-P05), informado na resposta |
| Popularidade dominar a descoberta | “Você pode gostar” só tem restaurantes novos para o cliente, e o sinal é a afinidade, não o volume |
| Restaurante com poucos clientes parecer muito semelhante por acaso | mínimo de 5 clientes diferentes para entrar em “Você pode gostar” (RN-P02) |
| Cliente sem histórico | só “Populares na sua região” (RN-P03) |
| Histórico de 4 semanas | o método é o mesmo com um histórico maior, no mesmo formato |

## 11. Próximas fases

- Modelo supervisionado que aprenda os pesos com os pedidos, usando também o horário e o dia da semana.
- Número de avaliações e feedback explícito do cliente (“não gostei”).
- Distância real até o endereço do cliente.
- Teste A/B na praça, medindo cliques e pedidos em restaurantes novos.
