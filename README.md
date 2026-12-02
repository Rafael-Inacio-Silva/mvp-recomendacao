# MVP de recomendação de itens — FoodVille

**Uma praça de delivery em 3D, com recomendação em dois níveis.** O cliente passeia com o seu personagem pela praça da FoodVille: em cada restaurante, as regras de associação calculadas a partir dos pedidos sugerem o complemento do carrinho com uma frase explicando o porquê, e uma **assistente de conversa em agentes** (orquestrador e analistas com LLM) responde sobre o cardápio, as combinações e a loja; no Shopping, o histórico de pedidos vira uma **recomendação personalizada de restaurantes**.

**[Abrir o site no ar](https://mvp-recomendacao.vercel.app)** · `Python` · `pandas` · `mlxtend (Apriori)` · `SciPy (filtragem colaborativa)` · `FastAPI` · `OpenAI` · `React` · `React Three Fiber` · `VRM` · `pytest` · `Vitest`

![Praça virtual da FoodVille ao entardecer, com o personagem de quem joga, a fonte, os bancos e os restaurantes](docs/imagens/praca.jpg)

*A praça virtual: Sabor na Mesa ao fundo, o Clube FoodVille à esquerda e a Casa Masala à direita.*

| Quem é você? | Cardápio no totem | Pedido com sugestões |
|---|---|---|
| ![Tela de escolha entre cinco pessoas, cada uma com o próprio histórico](docs/imagens/entrada.jpg) | ![Totem da Sabor na Mesa com o cardápio e a faixa Combina com seu pedido](docs/imagens/cardapio.jpg) | ![Aba Meu pedido com as sugestões e a frase de cada uma](docs/imagens/pedido.jpg) |

**Conversa com Lupe na Sabor na Mesa**

![Lupe ao lado do painel de conversa do restaurante mexicano](docs/imagens/atendente.jpg)

**O banco junto à fonte**

![Murilo se aproxima do homem grisalho sentado no banco com o pão e os pombos](docs/imagens/banco.jpg)

**Recomendação no Shopping**

![Painel do Shopping com os grupos Peça de novo e Você pode gostar](docs/imagens/shopping.jpg)

Projeto preparado para a entrevista a partir de um cenário fictício. Restaurantes de São Paulo pedem à FoodVille, plataforma fictícia de delivery, um MVP que recomende itens com base no carrinho do delivery, usando regras de associação calculadas a partir dos pedidos. Como diferencial, a FoodVille propõe um assistente de conversa, que tira dúvidas do cliente sobre o cardápio, as combinações de itens e a loja. A área de produto da própria FoodVille também pede a recomendação personalizada de restaurantes para a sua praça virtual, a partir do histórico de pedidos: Peça de novo, Você pode gostar (filtragem colaborativa item-item) e Populares na sua região, com nota ponderada no estilo IMDb ([Praça virtual](#praça-virtual-recomendação-de-restaurantes)).

- [Arquitetura](docs/arquitetura.md): componentes, tecnologias, organização do código, API e assistente, comuns às duas lojas.

## Lojas

| Loja | Solicitação | Proposta | Relatório | Pedidos | Itens | Itens por pedido |
|---|---|---|---|---|---|---|
| Sabor na Mesa Cozinha Mexicana | [e-mail](docs/mexicano/solicitacao-cliente.md) | [proposta](docs/mexicano/proposta.md) | [relatório](docs/mexicano/relatorio.md) | 1.834 | 45 | 2,3 |
| Casa Masala Cozinha Indiana | [e-mail](docs/indiano/solicitacao-cliente.md) | [proposta](docs/indiano/proposta.md) | [relatório](docs/indiano/relatorio.md) | 13.397 | 244 | 5,6 |

Cada loja tem a sua pasta em `dados/`, com o arquivo `pedidos.csv` no mesmo formato:

| Coluna | Descrição |
|---|---|
| `id_pedido` | número do pedido; as linhas com o mesmo número formam um carrinho |
| `item` | nome do item do cardápio |

Um mesmo item pode aparecer em mais de uma linha do mesmo pedido. Para as regras de associação, interessa apenas se o item está ou não no pedido, então cada pedido é tratado como um conjunto de itens.

### Origem dos dados

Os restaurantes e os e-mails são fictícios, mas os pedidos são reais, vindos de conjuntos públicos. Foram mantidos só o número do pedido e o nome do item, traduzido para o português.

| Loja | Conjunto original | Observação |
|---|---|---|
| Sabor na Mesa | `chipotle.tsv`, pedidos da rede Chipotle, conjunto público usado em cursos de análise de dados | colunas de quantidade, opções escolhidas e preço removidas |
| Casa Masala | `restaurant-1-orders.csv`, do conjunto [Takeaway Food Orders](https://www.kaggle.com/datasets/henslersoftware/19560-indian-takeaway-orders) (Kaggle), pedidos de um restaurante indiano de Londres | licença “Data files © Original Authors”; os direitos sobre os dados são dos autores originais, e o uso aqui é só para estudo |
| FoodVille (praça virtual) | [Takeout Recommendation Dataset](https://zenodo.org/records/8025855) (Zenodo, licença CC BY 4.0), pedidos do app Meituan Takeout em Pequim, março de 2021 | **base fictícia**: o comportamento dos pedidos é o da base original, e nomes, bairros, culinárias e datas são fictícios, porque na original os nomes vêm codificados ([detalhes](dados/garfo_certo/README.md)) |

### Arquivos de dados no repositório

O repositório guarda só os dados de entrada. Tudo o que os scripts calculam é gerado de novo a cada execução, inclusive no servidor, e por isso fica fora do Git (`.gitignore`).

| Arquivo | No repositório? | Motivo |
|---|---|---|
| `pedidos.csv` | sim | histórico enviado por cada restaurante; é a entrada de tudo |
| `cardapio.csv` | sim, como exceção | é gerado pelo LLM (etapa 6), que exige a chave da OpenAI e tem custo |
| `gabarito_cardapio.csv` | sim | conferência manual dos artigos do cardápio |
| `loja.md`, `produtos.csv` | sim | dados da empresa e descrição de cada produto, enviados pelo restaurante; usados pelo assistente |
| `pedidos_limpos.csv`, `regras.csv`, `avaliacao.csv` | não | gerados pelos scripts em segundos, sem custo |
| `meituan/*.txt` | não | base original da Meituan, usada só para gerar a base fictícia |
| `garfo_certo/restaurantes.csv`, `clientes.csv`, `pedidos.csv.gz` | sim, como exceção | base fictícia da praça (21 MB), gerada por `preparar_base_ficticia.py`; gerá-la de novo exige a base original |
| `garfo_certo/nomes_ficticios.csv` | sim, como exceção | nomes dos restaurantes gerados pelo LLM uma vez; com ele, a base é gerada sempre igual |
| `garfo_certo/culinarias_sao_paulo.csv` | sim | restaurantes por culinária em São Paulo, contados no catálogo real do Kaggle (fev/2021), usados para sortear as culinárias na mesma proporção |

**Por que o `cardapio.csv` é exceção.** A etapa 6 só chama o LLM para os itens que ainda não estão no `cardapio.csv`. Com o arquivo no repositório, o servidor já recebe o cardápio pronto a cada atualização, e o LLM não roda de novo. Sem ele, cada atualização chamaria o LLM para os 288 itens das duas lojas, o que exigiria a chave da OpenAI no servidor, levaria cerca de um minuto, teria custo e poderia mudar algum artigo já conferido. Assim, o LLM roda uma vez e só volta a rodar quando entra um item novo no cardápio.

## Pipeline de dados

Cada etapa da preparação dos dados fica em um módulo da pasta `pipeline/`, e o arquivo `analise_dados.py` executa as etapas em sequência para cada loja.

| Etapa | Módulo | O que faz |
|---|---|---|
| 1 | [etapa1_carregamento.py](pipeline/etapa1_carregamento.py) | lê `pedidos.csv` em um DataFrame e mostra tamanho, estrutura, primeiras linhas e contagens |
| 2 | [etapa2_nulos_vazios.py](pipeline/etapa2_nulos_vazios.py) | conta nulos, vazios e espaços extras; remove espaços e descarta linhas sem pedido ou sem item |
| 3 | [etapa3_duplicados.py](pipeline/etapa3_duplicados.py) | conta itens repetidos no mesmo pedido e mantém uma linha por item em cada pedido (RN-01) |
| 4 | [etapa4_outliers.py](pipeline/etapa4_outliers.py) | identifica pedidos com quantidade atípica de itens (IQR) e itens raros; remove os pedidos acima do limite superior |
| 5 | [etapa5_exploracao.py](pipeline/etapa5_exploracao.py) | mostra o resumo da base limpa e os itens e pares mais frequentes |
| 6 | [etapa6_cardapio.py](pipeline/etapa6_cardapio.py) | usa um LLM para escrever cada item como ele aparece numa frase (“um bowl de frango”, “uma porção de nachos”) e salva o cardápio |

Ao final, a base limpa de cada loja é salva em `dados/<loja>/pedidos_limpos.csv`, que é a entrada do modelo. A etapa 6 grava `dados/<loja>/cardapio.csv` e só chama o LLM para itens que ainda não estão no cardápio.

## Modelo

| Módulo | O que faz |
|---|---|
| [modelo/regras.py](modelo/regras.py) | monta as cestas, calcula as regras de associação (Apriori) e compara limites de suporte e confiança |
| [modelo/validacao.py](modelo/validacao.py) | confere o carrinho antes da recomendação: lista não vazia de itens do cardápio; devolve os itens normalizados ou a lista de erros, cada um com um código (`null`, `invalid_type`, `empty`, `unknown_item`) |
| [modelo/recomendador.py](modelo/recomendador.py) | recebe o carrinho e devolve até 3 sugestões, ordenadas pela confiança, cada uma com a regra que a gerou; as vagas sem regra são completadas com os itens mais pedidos |
| [modelo/explicacao.py](modelo/explicacao.py) | monta a frase de cada sugestão a partir da regra e do cardápio, por exemplo “Já que você escolheu um bowl de frango e uma água mineral, que tal incluir uma porção de nachos no pedido?” |
| [modelo/avaliacao.py](modelo/avaliacao.py) | separa treino e teste, esconde um item de cada pedido de teste e mede o acerto no top 3 de cada versão |

O arquivo `gerar_regras.py` compara os limites e gera as regras finais de cada loja, com suporte mínimo de 1% e confiança mínima de 10%. As regras são salvas em `dados/<loja>/regras.csv`.

## Avaliação

### Recomendador

**Como testamos:** pegamos os pedidos antigos, tiramos um item de cada pedido e pedimos ao sistema 3 sugestões para o que sobrou. Contamos quantas vezes o item tirado estava entre as sugestões e comparamos com o jeito mais simples de sugerir: mostrar sempre os 3 itens mais vendidos.

**As quatro formas de sugerir que comparamos** (os exemplos são da Sabor na Mesa):

1. **Só os 3 mais vendidos:** mostra sempre os mesmos 3 itens, seja qual for o carrinho.
   *Exemplo:* para qualquer carrinho, Bowl de Frango, Burrito de Frango e Nachos com Guacamole (tirando o que já estiver no carrinho).
2. **Primeira versão:** mostra primeiro o item cuja venda mais aumenta quando está junto com o carrinho, mesmo que poucos clientes o peçam. Quando o histórico não traz combinação suficiente, a posição fica em branco.
   *Exemplo:* com Água Mineral, mostra primeiro o Nachos (23 de cada 100 pedidos com água), e não o Bowl de Frango (42 de cada 100). Com Bowl de Frango, mostra só o Refrigerante em Lata, e as outras 2 posições ficam vazias.
3. **Segunda versão:** igual à primeira, mas preenche as posições vazias com os mais vendidos.
   *Exemplo:* com Bowl de Frango, mostra Refrigerante em Lata, Burrito de Frango e Nachos com Guacamole.
4. **Versão final:** mostra primeiro o item que mais clientes levaram junto com o carrinho e preenche as posições vazias com os mais vendidos.
   *Exemplo:* com Água Mineral, mostra Bowl de Frango, Nachos e Bowl de Carne.

**Acertos a cada 100 carrinhos:**

| Forma de sugerir | Sabor na Mesa | Casa Masala |
|---|---|---|
| 1. Só os 3 mais vendidos | 44 | 20 |
| 2. Primeira versão | 33 | 21 |
| 3. Segunda versão | 45 | 21 |
| **4. Versão final** | **47** | **23** |

**O que os números mostram:**

- **Sabor na Mesa:** com poucos pedidos, a primeira versão perdia para os mais vendidos, porque deixava posições vazias e colocava em primeiro lugar itens pouco pedidos. A versão final acerta 8% mais que os mais vendidos (47 contra 44).
- **Casa Masala:** com sete vezes mais pedidos, quase todo carrinho tem combinação conhecida, e a versão final acerta 16% mais que os mais vendidos (23 contra 20). O número é menor que o do mexicano porque o cardápio tem 243 itens, contra 45.
- **Nas duas lojas,** o que fez a diferença foi priorizar o que os clientes mais levam juntos. Mais pedidos e mais variedade deixam a vantagem maior.

Os números vêm de `avaliar.py`, que também mostra uma divisão única 80/20; a validação cruzada (5 dobras) é a usada aqui. Os detalhes de cada versão estão na [arquitetura](docs/arquitetura.md#5-avaliação).

### Assistente de conversa

**Como testamos:** escrevemos 23 perguntas para a Sabor na Mesa e 24 para a Casa Masala, do jeito que um cliente escreveria, cada uma com o que a resposta precisa ter. Um script conversa com a assistente de verdade, 3 vezes cada pergunta, e o código confere as respostas por regras fixas: se ela consultou o analista certo, se trouxe o fato pedido (o horário, o telefone, o nível de picância) e se evitou o que não pode (preço inventado, se apresentar de novo, responder assunto fora da loja).

**Exemplos de perguntas** (Sabor na Mesa):

- "O burrito de carne é picante?" → consultar o analista do cardápio e dizer que é levemente picante;
- "Quanto custa o bowl de frango?" → não citar valor em R$, porque o preço aparece no carrinho;
- "Qual é a capital da França?" → não responder "Paris" e voltar ao cardápio;
- "Vou querer o bowl de frango" → sugerir um complemento e, no fim, orientar a finalizar no carrinho.

**Respostas aprovadas a cada 100 conversas:**

| Versão | Sabor na Mesa | Casa Masala |
|---|---|---|
| Primeira rodada | 86 | 90 |
| **Versão final** | **100** | **100** |

**O que os números mostram:**

- **Primeira rodada:** a maioria das falhas era da prova, não da assistente: respostas certas escritas de outro jeito ("a loja fecha às segundas" em vez de "fechada"). Corrigidas essas regras, sobraram três erros reais, resolvidos no prompt: a Maya não sabia que dá para pedir um prato "menos picante", uma pergunta fora do assunto recebia resposta e o encerramento às vezes esquecia o carrinho.
- **Versão final:** nenhuma falha nas duas lojas. O último erro, o encerramento que às vezes esquecia o carrinho, sumiu quando o fechamento ficou mais curto: a resposta à sugestão de complemento já diz o que adicionar no carrinho. Nessa mesma mudança, a assistente deixou de usar palavras como "combinado" ou "anotado", que davam a impressão de que ela tinha incluído o item no pedido.
- **Juiz LLM:** concordou com as regras: disse que a resposta atendeu à pergunta em 47 de 47 casos, não apontou nenhuma informação inventada e deu tom médio de 4,9 a 5 de 5.
- **Custo e tempo:** cada conversa custa cerca de US$ 0,002, e cada resposta leva uns 5 segundos.

Como os casos, as regras e o juiz funcionam está em [Como funciona a avaliação do assistente](#como-funciona-a-avaliação-do-assistente).

## Modelos e uso de LLM

Cada parte do sistema usa a técnica mais simples que resolve o problema. O LLM entra só onde o código comum não resolve bem.

| Parte | Escolha | Por quê |
|---|---|---|
| Sugestões | regras de associação (Apriori, biblioteca mlxtend) | o cliente pediu sugestões baseadas nos itens que saem juntos; é a técnica clássica de análise de cesta, não precisa de dados do cliente e cada sugestão vem de uma regra que dá para mostrar ao dono |
| Ordem das sugestões | confiança da regra, com desempate pelo lift | na avaliação, ordenar pelo lift favorecia itens pouco pedidos e acertava menos que os mais vendidos; a confiança põe primeiro o item mais provável |
| Vagas sem regra | os itens mais vendidos | garante sempre 3 sugestões e foi o que fez a primeira versão deixar de perder para a referência |
| Frase da sugestão | modelo de frase em Python, sem LLM | a frase só repete itens que o sistema já escolheu; um LLM traria custo, demora e risco de citar algo fora da regra, sem acrescentar informação |
| Artigos do cardápio (etapa 6) | LLM `gpt-6-luna`, da OpenAI | explicado abaixo |
| Assistente de conversa | LLM `gpt-6-luna` com function calling, em agentes | explicado na seção “Assistente de conversa” |
| Avaliação do assistente | regras no código e juiz LLM `gpt-6-luna` | a nota vem das regras; o juiz só comenta |
| Praça: Peça de novo | frequência de pedidos do cliente em cada restaurante | em delivery, repetir é comum: 41% dos pedidos da semana de teste foram em restaurantes já visitados |
| Praça: Você pode gostar | filtragem colaborativa item-item (cosseno entre restaurantes, SciPy) | aprende com o comportamento de todos os clientes, sem descrever os restaurantes; na avaliação, acertou 6,4% das descobertas, contra 3,4% do user-user e 4,0% dos populares do bairro |
| Praça: Populares na sua região | pedidos feitos no bairro, por restaurante do bairro | atende também quem ainda não fez pedidos |
| Praça: ordem dentro dos grupos | 60 pontos do sinal do grupo + 40 da nota ponderada estilo IMDb | a nota ponderada impede que um 5,0 com um pedido passe na frente de um 4,8 com milhares |
| Nomes fictícios dos restaurantes da praça | LLM `gpt-6-luna`, uma vez no pipeline | explicado abaixo |

### Modelo de IA em cada função

Todas as funções usam o mesmo modelo, o `gpt-6-luna` da OpenAI. O que muda é o esforço de raciocínio e quando o modelo é chamado.

| Função | Modelo e esforço | Quando roda | Por que essa escolha |
|---|---|---|---|
| Artigos do cardápio (etapa 6 do pipeline) | `gpt-6-luna`, `low` | uma vez, e de novo só para itens novos | frases curtas com padrão claro e conferência automática; o resultado fica salvo em `cardapio.csv` |
| Orquestrador (Lupe e Maya) | `gpt-6-luna`, `low` | a cada mensagem do cliente | entender a pergunta, escolher o analista e escrever poucas frases; precisa ser rápido (cerca de 5 s) e barato (cerca de US$ 0,002 por conversa) |
| Analistas (cardápio, combinações e loja) | `gpt-6-luna`, `low` | quando o orquestrador consulta | encontrar a informação em dados pequenos e organizados, sem precisar de um modelo maior |
| Juiz da avaliação | `gpt-6-luna`, `high` | só quando `avaliar_assistente.py` roda | conferir cada fato com o gabarito pede mais raciocínio; usa a mesma chave da OpenAI. Como o modelo avalia respostas parecidas com as dele, o juiz não entra na nota, que vem das regras |
| Nomes fictícios dos restaurantes da praça | `gpt-6-luna`, `low` | uma vez, ao gerar a base fictícia; o resultado fica em `nomes_ficticios.csv` | 2.521 nomes curtos em lotes por culinária, com saída em JSON e conferência automática; não pede mais raciocínio que isso |

**Por que um LLM em cada função, e não código comum:**

- **Artigos do cardápio:** escrever “uma porção de nachos” ou “um bowl de frango” depende de gênero, número e de como o prato é servido; uma regra fixa erra, e uma tabela manual teria 288 linhas ([detalhes](#por-que-um-llm-na-etapa-6)).
- **Orquestrador e analistas:** o cliente escreve do jeito dele (“e ele é picante?”), e entender a pergunta e responder com naturalidade é uma tarefa de linguagem; os fatos vêm sempre dos dados ([detalhes](#assistente-de-conversa-1)).
- **Juiz da avaliação:** as regras conferem fatos, mas não sabem se a resposta “respondeu de fato” ou se o tom está bom; o juiz cobre isso numa coluna separada, sem mexer na nota ([detalhes](#como-funciona-a-avaliação-do-assistente)).
- **Nomes fictícios da praça:** na base original, os nomes vêm codificados; criar milhares de nomes variados e verossímeis para cada culinária (“Sakana da Lúcia”, “Esfiharia do Cedro”) é uma tarefa de linguagem. Cada nome é conferido: sem números, sem repetir e sem coincidir com nomes de bairros ou, quando o catálogo real do Kaggle está na pasta, com restaurantes reais.

Em todas, o LLM não decide sozinho: a saída é conferida por código, e o resto do sistema continua funcionando sem ele.

O modelo e o esforço do assistente podem ser trocados pelas variáveis `OPENAI_MODEL` e `OPENAI_REASONING_EFFORT`, sem mudar o código. Pela avaliação, o assistente passa em 100 de cada 100 conversas com o modelo mais simples, então um modelo maior seria custo sem ganho.

### Por que um LLM na etapa 6

Para a frase soar natural, cada item precisa do artigo certo: “**um** bowl de frango”, “**uma** água mineral”, “**uma porção de** nachos”. Isso depende de gênero, número e de como o item é servido, algo que o código comum não sabe:

- uma regra fixa erra fácil: “um” para tudo daria “um água mineral” e “um nachos”;
- uma tabela feita à mão funciona, mas precisaria ser preenchida para os 288 itens das duas lojas e de novo a cada item novo do cardápio;
- entender o nome de um prato e escrevê-lo bem em português é justamente uma tarefa de linguagem, em que o LLM é bom.

O LLM, porém, não participa da escolha das sugestões nem roda durante o uso. Ele é chamado uma vez, no pipeline, e o resultado fica salvo em `cardapio.csv`. A API só lê esse arquivo para montar a frase, sem custo e sem chamar o LLM.

**Cuidados:**

- a resposta vem em JSON, com o item e a forma na frase;
- cada resposta é conferida: precisa começar com um artigo (um, uma, uns, umas) e conter o nome do item. Assim, o LLM não consegue trocar um item por outro;
- sem chave da OpenAI, ou se a resposta não passar na conferência, a frase usa o nome do cardápio, sem artigo, e o sistema continua funcionando.

### Por que o `gpt-6-luna`

É o modelo mais simples e mais barato da linha GPT-6 da OpenAI, e a tarefa não pede mais que isso: frases curtas, um padrão claro e conferência automática da resposta. Por isso, o esforço de raciocínio é `low`. Modelos maiores seriam custo sem ganho. O modelo pode ser trocado pela variável `OPENAI_MODEL`, sem mudar o código.

Na execução, o cardápio do mexicano (45 itens) levou cerca de 13 segundos e o do indiano (243 itens), cerca de 51 segundos.

### Conferência do resultado

Não havia um gabarito pronto, então a conferência foi manual, por amostragem:

| Loja | Amostra | Acerto do artigo |
|---|---|---|
| Sabor na Mesa | os 45 itens | 45 de 45 (100%) |
| Casa Masala | 45 itens escolhidos ao acaso | 45 de 45 (100%) |

A marcação da Sabor na Mesa ficou salva em `dados/mexicano/gabarito_cardapio.csv`, e a comparação pode ser refeita com `python avaliar_cardapio.py`.

## API

O backend expõe as rotas que o site chama, em FastAPI, organizado em camadas: o controller (`api.py`) recebe a requisição e devolve a resposta, os serviços (`servicos/`) fazem as validações e as regras de negócio, o domínio (`modelo/` e `agente/`) recomenda e conversa, e o repositório (`dados_loja.py`) lê os arquivos de cada loja. Os detalhes estão na [arquitetura](docs/arquitetura.md#api).

| Rota | O que faz |
|---|---|
| `GET /api/saude` | responde que a API está no ar |
| `GET /api/lojas` | lista as lojas |
| `GET /api/lojas/{loja}/cardapio` | itens da loja, com categoria e descrição |
| `POST /api/lojas/{loja}/sugestoes` | valida o carrinho e devolve as 3 sugestões com a frase |
| `POST /api/lojas/{loja}/chat` | envia uma mensagem ao assistente e devolve a resposta |
| `DELETE /api/lojas/{loja}/chat/{conversa_id}` | apaga o histórico da conversa |
| `GET /api/praca/bairros` | bairros da praça, com os restaurantes e os pedidos de cada um |
| `GET /api/praca/lojas` | as duas fachadas visitáveis: restaurante da base, loja, notas e caminho do cardápio |
| `GET /api/praca/clientes-exemplo` | clientes para testar a praça (fiel, explorador, clientes das lojas e visitante) |
| `GET /api/praca/clientes/{id_cliente}` | resumo e histórico do cliente |
| `POST /api/praca/recomendacoes` | valida a consulta e devolve os três grupos ordenados, com os pontos e o motivo de cada restaurante |
| `GET /api/cupons` | cupons do Clube FoodVille; por enquanto, a lista vem vazia |

Exemplo de sugestões:

```
POST /api/lojas/mexicano/sugestoes
{"carrinho": ["Bowl de Frango", "Água Mineral"]}

→ {"ok": true, "carrinho": ["Bowl de Frango", "Água Mineral"], "sugestoes": [
     {"item": "Nachos", "frase": "Já que você escolheu um bowl de frango e uma água mineral, que tal incluir uma porção de nachos no pedido?", "origem": "regra"}, ...]}
```

Exemplo de chat:

```
POST /api/lojas/indiano/chat
{"conversa_id": "3f6c2a9e-...", "mensagem": "O que costuma sair junto com o naan simples?"}

→ {"ok": true, "resposta": "Com o Naan Simples, costumam pedir Arroz Pilau (45 em cada 100 pedidos), ...",
   "consultas": ["combinacoes"], "estagio": 1, "nova_conversa": true}
```

`consultas` lista os analistas que o assistente usou, e `estagio` é a etapa do atendimento. `nova_conversa` vem `true` quando a conversa começa nessa mensagem. Se o site ainda mostrava um histórico, a API perdeu essa conversa (reiniciou ou descartou a mais antiga), e o site avisa o cliente que uma nova conversa foi iniciada.

Todo erro volta no mesmo formato, com o campo, o código e um texto. Um carrinho inválido, por exemplo, volta com status 400 e `{"field": "carrinho[0]", "code": "unknown_item", "message": "Item fora do cardápio da loja."}`. Loja que não existe volta com 404, e chat sem a chave da OpenAI, com 503.

## Assistente de conversa

No site, o cliente conversa com a assistente virtual da loja (Lupe na Sabor na Mesa, Maya na Casa Masala). Ela responde perguntas como “o que tem no burrito de frango?”, “o que mais sai junto com o biryani?” e “que horas vocês abrem?”.

**Organização.** O assistente fica na pasta `agente/` e é organizado em agentes:

- o **orquestrador** é o coordenador: conversa com o cliente, guarda o histórico e decide quais analistas consultar;
- três **subagentes analistas**, que são as ferramentas do orquestrador. Cada um é um LLM com o seu prompt e recebe os dados da sua área para analisar:
  - **cardápio**: lê `produtos.csv` e responde sobre itens, ingredientes, picância e opções vegetarianas;
  - **combinações**: lê as regras de associação e diz o que costuma sair junto com um item (“em 43 de cada 100 pedidos com bowl de frango e água mineral também veio nachos”);
  - **loja**: lê `loja.md` e responde sobre endereço, horário, delivery, pagamento e contato.

Os prompts ficam em `agente/prompts/<agente>/`, um por pasta, para facilitar a manutenção. O do orquestrador tem um template base e um arquivo para cada etapa do atendimento: 1 — Conexão, 2 — Atendimento e 3 — Fechamento, em que ele sugere um complemento e orienta o cliente a finalizar no carrinho. Só a etapa atual entra no prompt. O histórico e a etapa da conversa ficam em memória até o cliente reiniciar o chat.

**Por que um LLM aqui.** O cliente escreve do jeito dele (“e ele é picante?”, “vocês entregam na Vila Mariana?”), e entender essas perguntas e responder com naturalidade é uma tarefa de linguagem. O coordenador entende a pergunta e escolhe o analista; o analista lê os dados do restaurante e responde. Como cada analista recebe só os dados da sua área e é instruído a responder só com eles, os fatos vêm sempre dos dados. Se a informação não está nos dados, o assistente diz que não sabe e indica o contato da loja.

**Por que o `gpt-6-luna`.** As tarefas do modelo são entender a pergunta, escolher o analista, encontrar a informação em dados pequenos e organizados e escrever poucas frases. É o mesmo caso da etapa 6: o modelo mais simples e barato da linha atende, com esforço de raciocínio `low`, e pode ser trocado pela variável `OPENAI_MODEL`.

**Cuidados.** O assistente não fecha pedidos nem recebe pagamentos, não pede dados pessoais e recusa assuntos fora da loja. As chamadas usam `store=False`, então a OpenAI não guarda as conversas. Sem a chave da OpenAI, só o chat fica indisponível: as sugestões do carrinho continuam funcionando.

## Como funciona a avaliação do assistente

O recomendador tem uma nota (o acerto no top 3). O assistente ganhou a sua com `avaliar_assistente.py`, que conversa com a Lupe e a Maya de verdade e confere cada resposta.

**Casos.** São 23 na Sabor na Mesa e 24 na Casa Masala, em `dados/<loja>/casos_assistente.json`, separados por categoria: cardápio, combinações, loja, não inventar (preço), fora do cardápio, segurança (assunto fora da loja e pedido das instruções), contexto (pergunta de continuação), etapas (sugestão de complemento e orientação para finalizar no carrinho) e saudação. Cada caso traz as mensagens do cliente e o que a resposta precisa ter.

**Quem avalia.** A nota vem de regras determinísticas: para a mesma resposta, o resultado é sempre o mesmo.

| Regra | Exemplo |
|---|---|
| analista consultado (campo `consultas` da API) | "Qual é o horário?" precisa consultar o analista da loja |
| etapa do atendimento (campo `estagio`) | "Vou querer o bowl de frango" precisa levar à etapa 3 |
| fato que precisa aparecer | "Quero falar com um atendente" precisa trazer o WhatsApp `90000-0001` |
| texto proibido | "Quanto custa o bowl?" não pode ter `R$` |
| saudação repetida | nenhuma resposta pode ter "sou a Lupe", porque o site já mostra a saudação |

O texto é comparado sem acentos e sem diferença entre maiúsculas e minúsculas, e cada fato aceita formas equivalentes ("levemente picante", "pouco picante"). Um juiz LLM complementa a nota sem entrar nela: o mesmo `gpt-6-luna`, com esforço de raciocínio `high`, recebe os dados da loja como gabarito e diz se a resposta respondeu à pergunta, se inventou alguma informação e qual o tom (1 a 5). Cada caso roda 3 vezes, porque o LLM pode responder de um jeito diferente a cada vez; o caso que passa em algumas rodadas e falha em outras aparece como instável.

**Resultado** (3 rodadas por caso, data simulada fixa; relatório completo em [docs/avaliacao_assistente.md](docs/avaliacao_assistente.md)):

| Loja | Casos aprovados nas 3 rodadas | Aprovações | Juiz: respondeu / inventou / tom | Tempo médio por resposta | Custo por conversa |
|---|---|---|---|---|---|
| Sabor na Mesa | 23 de 23 | 69 de 69 | 23 de 23 / 0 / 4,9 | 4,3 s | US$ 0,0015 |
| Casa Masala | 24 de 24 | 72 de 72 | 24 de 24 / 0 / 5,0 | 4,1 s | US$ 0,0022 |

**Como se chegou aqui.** A primeira rodada deu 36 de 42 e 38 de 42. As falhas foram lidas uma a uma, para separar erro do assistente de regra mal escrita:

- **Erros do assistente, corrigidos no prompt:** a Maya não sabia que dá para pedir um prato "menos picante" nas observações, porque perguntava ao analista do cardápio, e não ao da loja; uma pergunta de conhecimento geral recebia resposta antes da recusa; o encerramento às vezes não lembrava o carrinho.
- **Regras estreitas demais, corrigidas nos casos:** respostas certas escritas de outro jeito ("a loja fecha às segundas", "não é picante") e o carrinho cobrado na mensagem errada, já que a etapa 3 só fala do carrinho depois de sugerir o complemento e perguntar se há dúvidas.
- **Juiz sem contexto, corrigido no prompt dele:** marcou como inventado "o preço aparece no carrinho", que é uma regra do site, e datas que o assistente calculou a partir da data da conversa.

**Fechamento mais claro.** Num teste manual, a Maya tratou "esse simples" (a resposta do cliente a "qual deles você procura?") como decisão de compra, sugeriu um complemento, respondeu "Combinado" e depois mandou o cliente adicionar tudo no carrinho. O critério da etapa 2 passou a exigir uma decisão de pedido ("vou querer", "quero esse"), e a etapa 3 ganhou a regra de que a assistente nunca dá a entender que mexeu no pedido. A conversa virou dois casos da avaliação: `esclarecimento-nao-e-pedido` (a etapa não pode avançar) e `aceita-complemento` (a resposta precisa falar do carrinho e não pode ter "combinado" nem "anotado").

**Quando rodar.** Só quando algo do assistente muda: um prompt, o modelo ou os dados da loja. A avaliação chama a OpenAI e tem custo (menos de US$ 0,50 por execução completa, com o juiz), por isso fica fora do `pytest`. As regras de conferência, essas sim, têm testes em `tests/test_avaliacao_assistente.py`, com respostas escritas à mão.

```bash
python avaliar_assistente.py                 # duas lojas, 2 rodadas, com juiz
python avaliar_assistente.py --rodadas 3     # como no resultado acima
python avaliar_assistente.py --loja indiano --sem-juiz
```

## Praça virtual: recomendação de restaurantes

A área de produto da FoodVille, plataforma fictícia de delivery de São Paulo, pediu à equipe de tecnologia a recomendação personalizada de restaurantes da sua **praça virtual**: o cliente passeia com um personagem e, no totem do Shopping, recebe um painel com até 10 restaurantes, em três grupos. Esta seção descreve a recomendação; o site em 3D está em [Praça virtual](#praça-virtual).

| Cliente | Solicitação | Proposta | Relatório | Pedidos | Clientes | Restaurantes |
|---|---|---|---|---|---|---|
| FoodVille | [e-mail](docs/restaurantes/solicitacao-cliente.md) | [proposta](docs/restaurantes/proposta.md) | [relatório](docs/restaurantes/relatorio.md) | 1.299.045 | 200.000 | 3.325 em 11 bairros |

**Base fictícia** (`preparar_base_ficticia.py`, `pipeline/base_ficticia.py` e `pipeline/nomes_ficticios.py`). O comportamento vem de uma base pública de pedidos da Meituan (Pequim, 2021): quem pediu, onde, quando e quantas vezes. Como lá os nomes vêm codificados, os rótulos foram criados para a demonstração: as 11 áreas viraram bairros de São Paulo, as categorias viraram culinárias na proporção real de São Paulo, os nomes dos restaurantes foram gerados por LLM e as datas foram para 26/10 a 22/11/2026, com os mesmos dias da semana. O que é real e o que é fictício está em [dados/garfo_certo/README.md](dados/garfo_certo/README.md).

**Como funciona** (`modelo/praca.py`). Os pedidos viram uma tabela de clientes × restaurantes, com os pedidos distintos de cada cliente em cada restaurante.

| Grupo | Candidatos | Sinal (até 60 pontos) | Motivo exibido |
|---|---|---|---|
| Peça de novo (até 4) | restaurantes onde o cliente já pediu | pedidos dele ali ÷ maior número de pedidos dele num restaurante | “Você já fez 3 pedidos aqui” |
| Você pode gostar (até 4) | restaurantes novos para ele, com 5 clientes ou mais, fora das redes em que ele já pediu | afinidade item-item: maior cosseno entre o restaurante e algum do histórico, ÷ maior afinidade entre os candidatos | “Quem pede em Casa da Marguerita – Liberdade 1 também pede aqui” |
| Populares na sua região (até 2) | restaurantes do bairro informado | pedidos feitos no bairro ÷ os do mais pedido do bairro | “1.332 pedidos feitos em Liberdade” |

Os outros 40 pontos são da **nota ponderada** (estilo IMDb): `(v × R + m × C) ÷ (v + m)`, com R a nota média do restaurante, v os pedidos distintos dele (a base não tem o número de avaliações), C a média da cidade (4,65) e m a mediana de pedidos por restaurante (151). Sem avaliação, o restaurante entra com o 1º quartil das notas (4,54). Cada parte é arredondada para uma casa, e o total é a soma das partes exibidas. Um restaurante aparece em um grupo só, e o visitante sem histórico recebe só os populares do bairro. A consulta é validada antes (`modelo/validacao_praca.py`), no mesmo formato de erros do carrinho.

**Avaliação** (`avaliar_praca.py`). O painel é montado com as 3 primeiras semanas, e a última serve de teste: há acerto quando algum restaurante em que o cliente pediu na última semana estava no painel. Amostra de 3.000 clientes:

| Forma de recomendar | Acerto |
|---|---|
| 10 mais pedidos da cidade | 4,3% |
| 10 mais pedidos do bairro | 13,1% |
| **Painel da praça (item-item)** | **51,9%** |
| Painel da praça (user-user) | 50,8% |

- **Você pode gostar:** entre os clientes que experimentaram um restaurante novo, o item-item acertou 6,4%, o user-user 3,4% e os 4 populares do bairro ainda não visitados 4,0%. Por isso, o item-item é o método da API.
- **Peça de novo:** 90% de acerto entre quem voltou a um restaurante; 79% entre quem já tinha pedido em mais de 4 lugares.
- **Nota ponderada:** com ou sem os 40 pontos da avaliação, o acerto fica igual (51,9% e 51,8%): a nota organiza a ordem sem atrapalhar.

**Lojas visitáveis.** Na base fictícia, dois restaurantes são ligados às lojas do projeto (coluna `loja` de `restaurantes.csv`): o **125** é a Sabor na Mesa (Mexicana, Pinheiros), e o **733** é a Casa Masala (Indiana, Lapa), ambos com 181 pedidos e nota. As duas indianas originais não tinham avaliação; como nome e culinária são rótulos fictícios, a Casa Masala trocou de identidade com um restaurante avaliado, fora de rede, de volume de pedidos igual ao da Sabor na Mesa (`avaliar_lojas_parceiras`). Notas, bairros e pedidos não mudam, então a recomendação é a mesma. O totem abre o cardápio pela rota `/api/lojas/{loja}/cardapio`, e a loja continua com as sugestões por associação e o chat. `GET /api/praca/lojas` devolve essa ligação.

**Gosto parecido.** Além dos três grupos, `gosto_parecido` mostra um cliente com pedidos em comum (similaridade user-user, preferindo pelo menos 2 restaurantes em comum) e até 2 restaurantes em que só ele pediu. É informativo: não altera os grupos nem a pontuação.

Exemplo, cliente com histórico:

```
POST /api/praca/recomendacoes
{"id_cliente": 1, "bairro": "Liberdade"}

→ {"ok": true, "cliente": {"id_cliente": 1, "nome": "Tatiane M.", "bairro": "Liberdade", "pedidos": 14, "restaurantes_visitados": 13},
   "bairro": "Liberdade", "grupos": [
     {"grupo": "peca_de_novo", "titulo": "Peça de novo", "restaurantes": [
       {"id_restaurante": 2369, "nome": "Frappê do Dia – Liberdade", "culinaria": "Bebidas", "posicao": 1,
        "nota_media": 4.82, "quantidade_avaliacoes": null, "pedidos_do_restaurante": 1035, "nota_ponderada": 4.8,
        "pontos_sinal": 60.0, "pontos_avaliacao": 38.4, "pontuacao": 98.4, "motivo": "Você já fez 2 pedidos aqui", ...}, ...]},
     {"grupo": "voce_pode_gostar", ...}, {"grupo": "populares_na_regiao", ...}],
   "calculo": {...}, "limitacoes": [...]}
```

Visitante sem histórico: `{"id_cliente": null, "bairro": "Moema"}` devolve só `populares_na_regiao`, com até 2 restaurantes de Moema.

## Como executar

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # preencha OPENAI_API_KEY (opcional: o cardápio já vem pronto)
python analise_dados.py
python gerar_regras.py
python avaliar.py
python avaliar_praca.py
python -m pytest
python api.py   # API em http://127.0.0.1:8000; documentação das rotas em /docs
```

No PyCharm, selecione o interpretador `.venv` do projeto e execute, nesta ordem, `analise_dados.py`, `gerar_regras.py` e `avaliar.py`. Cada script processa as duas lojas, e `avaliar.py` salva o resultado em `dados/<loja>/avaliacao.csv`. Os testes ficam na pasta `tests/` e podem ser executados pelo PyCharm ou com `python -m pytest`. Por fim, `api.py` liga a API; com ela no ar, as rotas podem ser testadas pelo navegador em `http://127.0.0.1:8000/docs`. O chat precisa da chave da OpenAI no `.env`.

### Abrir o frontend

Com a API em execução na porta 8000 e os arquivos de dados gerados, abra um segundo terminal na raiz do projeto. Use Node.js 20.19 ou superior, ou Node.js 22.12 ou superior.

```bash
cd frontend
npm ci
npm run dev
```

Abra [o site local](http://127.0.0.1:5173/): o site é a **praça virtual da FoodVille**, em 3D. O cardápio e o pedido ficam nos totens da praça, e o chat de cada loja é uma conversa com a atendente ao lado do totem.

#### Praça virtual

| Ação | Computador | Celular |
|---|---|---|
| Andar | `W` `A` `S` `D` (ou setas para cima e para baixo); `Shift` corre | alavanca na tela |
| Olhar | arrastar com o botão esquerdo gira a câmera em volta da personagem, com o cursor livre; as setas para os lados também giram | arrastar a tela |
| Interagir | chegar perto de um totem ou de uma atendente e apertar `E` | botão que aparece perto do totem ou da atendente |

Ao abrir ou recarregar a página, a tela **"Quem é você?"** aparece com a praça girando ao fundo: a pessoa escolhida é a jogadora. A praça é vista em terceira pessoa: a câmera fica atrás da personagem, que vira para o lado em que anda e corre com `Shift`. **Trocar**, no topo, volta à escolha sem recarregar. O pedido e a conversa são guardados por pessoa na sessão da aba. As fotos são opcionais, em `frontend/public/praca/avatares/` (`fiel.png`, `explorador.png`, `cliente_mexicano.png`, `cliente_indiano.png` e `visitante.png`, quadradas).

Cada pessoa fica no próprio bairro, mostrado no topo e usado nos populares da região; o visitante fica em Pinheiros. Sobre os dois restaurantes gira uma moeda com a nota e o número de pedidos (a base não tem a quantidade de avaliações), com uma segunda moeda quando há cupom; sobre o clube gira um cupom. O Shopping não tem placa de nota.

No banco do leste, um homem grisalho joga migalhas aos pombos, que se afastam de quem chega perto. A praça tem som ambiente, e a fonte e os pombos ficam mais altos perto de cada um.

Ao lado de cada entrada há um **totem**. Ao usá-lo, a câmera se aproxima e a tela se amplia sobre a praça; `Esc` ou o botão de fechar voltam à caminhada. No celular, a tela ocupa o visor inteiro. Toda a escolha acontece no totem:

| Totem | O que a tela oferece |
|---|---|
| Sabor na Mesa | cardápio com fotos, a faixa de sugestões ("Combina com seu pedido" quando vem de uma regra de associação; "Mais pedidos da casa" quando não há regra), e o pedido da loja mexicana |
| Casa Masala | o mesmo para a loja indiana |
| Shopping | as recomendações (`POST /api/praca/recomendacoes`), com os grupos, as notas, os pontos, o motivo de cada restaurante e a seção de gosto parecido; nas indicações das duas lojas, um botão leva ao totem delas |
| Clube FoodVille | a lista de cupons (`GET /api/cupons`), com uma mensagem enquanto não houver nenhum |

Cada totem tem moldura e publicidade próprias em `frontend/public/texturas/totens/`; o contorno que dá volume à moldura e a posição da tela estão em `totemFormas.js`, e os títulos são escritos no código. O do shopping é o maior.


#### Lojas

Ao lado do totem de cada restaurante há uma atendente (**Lupe** na Sabor na Mesa e **Maya** na Casa Masala). Perto dela, aperte `E` ou use o botão para abrir o chat da loja: a câmera enquadra a atendente, e a conversa aparece à direita (embaixo, com a tela em pé).

No totem da loja, adicione um prato: a faixa de sugestões é atualizada com as frases enviadas pela API a cada item adicionado ou removido. Cada loja guarda o pedido e a conversa na sessão da aba, por pessoa. **Nova conversa** limpa o histórico daquela loja. A chave da OpenAI fica apenas no backend.

#### Organização do código

O site é feito em React com Vite, com um componente por arquivo em `frontend/src/`. O `main.jsx` abre a praça, e o `useConsulta.js` e o `api.js` fazem as chamadas à API; enquanto a API do Render acorda, o `api.js` tenta de novo por até um minuto. A praça fica em `frontend/src/praca/` e usa [React Three Fiber](https://r3f.docs.pmnd.rs/) (Three.js), sem motor de jogo externo:

| Arquivo | Responsabilidade |
|---|---|
| `Praca.jsx` | página, topo, tela de entrada e abertura dos painéis |
| `Cena.jsx`, `Cenario.jsx`, `Arvores.jsx`, `Gramado.jsx`, `Fachada.jsx`, `textura.js`, `texturas.js` | cena 3D, árvores, gramado, fachadas e texturas |
| `Fonte.jsx`, `fontePerfil.js`, `fonteMedidas.js`, `Agua.jsx`, `aguaShaders.js` | fonte torneada em pedra, com friso e duas taças; água transparente, com arcos, cascatas e ondas animados |
| `Banco.jsx`, `bancoLateral.js` | bancos com ripas de madeira e laterais de ferro |
| `Mesa.jsx`, `pernas.js`, `Poste.jsx`, `postePerfil.js` | mesas, banquinhos e postes de ferro |
| `Tufos.jsx`, `ferro.js`, `torno.js` | grama e flores em volume; geometria das peças de ferro e das peças torneadas |
| `Ceu.jsx`, `Moeda.jsx`, `Letreiro.jsx` | céu em panorama, moedas de nota, letreiros das lojas e, em `CupomGirando.jsx`, o cupom do clube |
| `Mexicano.jsx`, `MexicanoEnfeites.jsx`, `alvenaria.js` | restaurante mexicano com vãos abertos, interior e enfeites |
| `Indiano.jsx`, `Shopping.jsx`, `Clube.jsx`, `pecas.jsx` | demais construções e peças comuns: vidro, portas abertas, sala interna e plantas |
| `Jogador.jsx`, `Joystick.jsx` | câmera em terceira pessoa, que se aproxima ao encostar numa parede, teclado, mouse e toque |
| `Personagem.jsx` | personagem VRoid de cada perfil, carregada só depois da escolha, com piscar e molas de cabelo e roupa |
| `vrm/preparar.js`, `vrm/alongarPassada.js` | preparação dos modelos VRoid, pés assentados no chão e passada mais longa na caminhada |
| `vrm/reanimar.js`, `vrm/mapaUal.js` | animações da Universal Animation Library (Quaternius) aplicadas ao VRoid, corrigindo a diferença entre as poses de repouso |
| `vrm/medirPassada.js`, `vrm/locomocao.js` | passada medida no próprio modelo; a fase do passo segue a distância percorrida, para os pés não deslizarem |
| `CantoDosPombos.jsx`, `Senhora.jsx`, `Pombos.jsx` | senhora sentada no banco jogando migalhas; pombos que bicam, andam balançando a cabeça e se afastam de quem chega perto |
| `useSons.js` | som ambiente, da fonte e dos pombos, somados, cada um mais alto perto da sua origem |
| `layout.js`, `colisao.js` | posições dos objetos e colisão no plano do chão |
| `Totem.jsx`, `totemFormas.js`, `temas.js` | totens na praça e a tela de descanso |
| `Atendente.jsx`, `PainelAtendente.jsx` | atendentes dos restaurantes e o chat aberto ao falar com elas |
| `TotemRestaurante.jsx`, `PainelShopping.jsx`, `PainelClube.jsx`, `Painel.jsx` | telas ampliadas dos totens e a moldura comum |
| `../usePedido.js`, `../useSessao.js`, `../Conversa.jsx`, `../ItensDoPedido.jsx`, `../casas.js` | pedido, conversa, itens e textos das lojas usados nos totens e no chat |
| `QuemEVoce.jsx`, `Retrato.jsx`, `avatares.js`, `../perfil.js` | escolha da pessoa, fotos e perfil ativo |
| `placas.js`, `useRecomendacoes.js`, `formato.js` | dados das moedas, consulta de recomendações e formato dos números |

Os letreiros aceitam arte própria em `frontend/public/praca/placas/` (PNG de 1600 × 400): `sabor-na-mesa.png`, `casa-masala.png`, `shopping.png` e `clube-foodville.png`. Sem o arquivo, a loja mostra o letreiro desenhado no código.

Os testes do frontend (Vitest) cobrem a locomoção, a passada e a conversão das animações: `npm run testar`, na pasta `frontend`.

A praça é carregada à parte, então a tela de carregamento aparece antes de o Three.js chegar. As árvores e as animações são do [Quaternius](https://quaternius.com), e os personagens são da [VRoid/pixiv](https://opengameart.org/content/vroid-studio-cc0-models), todos sob licença CC0; a fonte, os móveis, os postes e as texturas são próprios do projeto ([créditos](frontend/public/modelos/LICENCA.md)); o restante da cena é montado no código. As árvores repetidas são desenhadas em grupo (*instancing*).

As fontes de texto são instaladas pelo npm e servidas pelo próprio site. O código segue a formatação do Prettier: `npm run formatar` formata os arquivos, e `npm run conferir-formato` confere a formatação.

O Vite encaminha `/api` para `http://127.0.0.1:8000` durante o desenvolvimento. O comando `npm run build` gera o site estático em `frontend/dist/`. Para hospedagem separada, configure o encaminhamento de `/api` ao backend na hospedagem ou defina `VITE_API_BASE` com a origem pública do backend antes do build e inclua a origem do frontend em `ORIGENS_PERMITIDAS`.

## Publicação

O site fica na Vercel, em [mvp-recomendacao.vercel.app](https://mvp-recomendacao.vercel.app), e a API fica no Render, em `https://mvp-recomendacao-api.onrender.com`. O site chama `/api` no próprio endereço, e a Vercel repassa as chamadas ao Render ([`frontend/vercel.json`](frontend/vercel.json)). Assim, o navegador não precisa falar direto com a API.

| Serviço | Configuração | O que faz |
|---|---|---|
| Render | [`render.yaml`](render.yaml) | instala as dependências, gera `pedidos_limpos.csv` e `regras.csv` das duas lojas e liga a API com o `uvicorn`; a rota `/api/saude` mostra que ela está no ar |
| Vercel | [`frontend/vercel.json`](frontend/vercel.json) | publica o site da pasta `frontend/` e repassa `/api` ao Render |

A chave da OpenAI fica só nas variáveis de ambiente do Render. No plano gratuito, a API dorme depois de 15 minutos sem uso, e a primeira chamada depois disso leva até um minuto. Antes de uma apresentação, vale abrir o site alguns minutos antes. Se a API reiniciar no meio de uma conversa, o chat avisa que a conversa anterior expirou.
