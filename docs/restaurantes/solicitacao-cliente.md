# Solicitação do cliente (cenário fictício)

**De:** Lucas Andrade — Gerente de Produto, FoodVille
**Para:** Equipe de tecnologia da FoodVille
**Assunto:** Proposta para MVP de recomendação personalizada na praça virtual
**Anexos:** pedidos.csv.gz, clientes.csv e restaurantes.csv

Olá, pessoal de tecnologia, tudo bem?

Sou o Lucas, gerente de produto da FoodVille, uma plataforma de delivery fictícia de São Paulo. Vimos o trabalho de vocês com as sugestões de itens da Sabor na Mesa e da Casa Masala e queremos levar a recomendação um passo antes: ajudar cada cliente a escolher **onde** pedir.

Estamos criando a **praça virtual da FoodVille**. Em vez de uma lista, o cliente entra numa praça com o seu avatar, passeia pelas fachadas e recebe, num painel, os restaurantes recomendados para ele. A Sabor na Mesa e a Casa Masala, que já trabalham com vocês, terão fachadas na praça, e o cliente poderá entrar nelas para ver o cardápio e pedir.

Hoje, o aplicativo mostra a mesma lista para todo mundo. Sabemos que muita gente pede sempre nos mesmos lugares, mas também queremos que o cliente descubra restaurantes novos. Por isso, pensamos no painel em três partes:

- **Peça de novo:** os restaurantes onde o cliente já pediu;
- **Você pode gostar:** restaurantes onde ele nunca pediu, mas que combinam com o histórico dele;
- **Populares na sua região:** os mais pedidos no bairro, que também servem para quem ainda não fez nenhum pedido.

Em cada parte, a ordem deve levar em conta o motivo da recomendação e a avaliação do restaurante. Só que uma nota 5,0 com pouquíssimas avaliações não pode passar na frente de um restaurante bem avaliado por muita gente. Já vimos loja nova aparecer com uma única nota, dada pelo próprio dono.

Cada restaurante recomendado precisa vir com uma explicação curta e verdadeira, como “Você já fez 3 pedidos aqui”. O painel da praça vai mostrar também os pontos de cada parte do cálculo, para o cliente entender o porquê.

Em anexo, mando o histórico de 4 semanas de pedidos de São Paulo (pedidos.csv.gz), com o cliente, o restaurante, a data e o bairro de cada pedido, a lista de clientes (clientes.csv) e o cadastro dos restaurantes (restaurantes.csv), com a nota média de cada um. O cadastro não guarda quantas avaliações cada restaurante recebeu.

Para o MVP, esperamos:

- uma API que receba o cliente e o bairro e devolva os três grupos já ordenados, com os pontos e a explicação de cada restaurante;
- a ligação com as lojas da Sabor na Mesa e da Casa Masala, para que as fachadas abram o cardápio delas;
- uma avaliação mostrando se a recomendação acerta mais do que mostrar os mais pedidos para todo mundo;
- uma apresentação dos dados usados e de como o sistema monta cada grupo.

A praça em si, com o mapa e o avatar, será feita numa segunda etapa. Também não precisamos de integração com pagamento, entrega ou login nesta fase.

Vocês podem nos enviar uma proposta com a solução sugerida, o prazo estimado e os critérios que usariam para avaliar se as recomendações estão boas?

Obrigado, fico no aguardo!

Lucas Andrade
Gerente de Produto | FoodVille
São Paulo – SP
lucas.andrade@foodville.example
