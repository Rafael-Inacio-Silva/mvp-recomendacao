# Créditos dos modelos 3D e das texturas

Os modelos da Kenney e do Quaternius e a textura da fonte são publicados sob [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) (domínio público). As texturas das árvores são próprias do projeto.

## Kenney

Do repositório [KenneyNL/Starter-Kit-City-Builder](https://github.com/KenneyNL/Starter-Kit-City-Builder), de [Kenney](https://kenney.nl).

| Arquivo | Uso na praça |
|---|---|
| `pavement-fountain.glb` | base e bacia da fonte no centro |
| `Textures/colormap.png` | paleta que o modelo referencia; a praça aplica as texturas próprias por cima |

## Quaternius

Árvores de [Quaternius](https://quaternius.com) (pacote Stylized Nature MegaKit), baixadas pelo Poly Pizza.

| Arquivo | Uso na praça | Origem |
|---|---|---|
| `arvores/arvore.glb` | árvore de copa redonda | [poly.pizza/m/qZtx0AHhcy](https://poly.pizza/m/qZtx0AHhcy) |
| `arvores/pinheiro.glb` | pinheiro | [poly.pizza/m/79gmlLnweB](https://poly.pizza/m/79gmlLnweB) |

As texturas originais foram separadas dos modelos, para as duas árvores usarem a mesma casca. A geometria e o mapeamento UV não mudaram.

## Texturas das árvores

Criadas para a praça no lugar das originais, em 1K, no formato webp.

| Arquivo em `arvores/texturas/` | Uso na praça |
|---|---|
| `casca.webp` | cor do tronco e dos galhos das duas árvores |
| `casca-relevo.webp` | mapa normal, calculado a partir da casca |
| `folhas.webp` | folhas da árvore de copa redonda |
| `folhas-pinheiro.webp` | ramos do pinheiro |

## Textura do gramado

Própria do projeto, em 1K, no formato webp, na pasta `frontend/public/texturas/`.

| Arquivo | Uso na praça |
|---|---|
| `gramado.webp` | cor do gramado de fora e dos canteiros, repetida a cada 2 m |
| `gramado-relevo.webp` | mapa normal, calculado a partir da cor |

## Texturas da fonte

Próprias do projeto, em 1K, no formato webp, na pasta `frontend/public/texturas/`. As coordenadas de textura da base e da bacia são calculadas no código (`Fonte.jsx`), sem alterar o arquivo do modelo. A água, os jatos e o bico são feitos no código, no lugar do bloco central do modelo.

| Arquivo | Uso na praça |
|---|---|
| `pedra.webp` | base e bacia da fonte, repetida a cada 1 m |
| `anel.webp` | calçamento do anel em volta da fonte, repetido a cada 2 m |
| `pedra-relevo.webp`, `anel-relevo.webp` | mapas normais, calculados a partir das cores |

## Textura do chão

Própria do projeto, em 1K, no formato webp, na pasta `frontend/public/texturas/`.

| Arquivo | Uso na praça |
|---|---|
| `chao.webp` | calçamento de paralelepípedos do piso, repetido a cada 2,5 m |
| `chao-relevo.webp` | mapa normal, calculado a partir da cor |

## Bancos

Modelo próprio do projeto, montado no código (`Banco.jsx`): as ripas são peças separadas e as laterais de ferro são extrudadas a partir de um desenho próprio, guardado como contornos em `bancoLateral.js`.

| Arquivo em `frontend/public/texturas/` | Uso na praça |
|---|---|
| `madeira.webp` | cor das ripas envernizadas |
| `madeira-relevo.webp` | mapa normal, calculado a partir da cor |
