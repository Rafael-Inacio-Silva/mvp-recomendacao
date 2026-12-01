# Créditos dos modelos 3D e das texturas

Os modelos e as animações do Quaternius são publicados sob [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) (domínio público). A fonte, os bancos, as mesas, os postes e as texturas são próprios do projeto.

## Quaternius

Árvores de [Quaternius](https://quaternius.com) (pacote Stylized Nature MegaKit), baixadas pelo Poly Pizza.

| Arquivo | Uso na praça | Origem |
|---|---|---|
| `arvores/arvore.glb` | árvore de copa redonda | [poly.pizza/m/qZtx0AHhcy](https://poly.pizza/m/qZtx0AHhcy) |
| `arvores/pinheiro.glb` | pinheiro | [poly.pizza/m/79gmlLnweB](https://poly.pizza/m/79gmlLnweB) |

Animações da [Universal Animation Library](https://quaternius.itch.io/universal-animation-library) (Quaternius, CC0), versão Standard. Do arquivo original ficaram só os clipes usados, sem a malha.

| Arquivo | Uso na praça |
|---|---|
| `personagens/animacoes.glb` | clipes Idle_Loop, Walk_Loop, Jog_Fwd_Loop e Sitting_Idle_Loop, e A_TPose como pose de repouso da conversão, aplicados aos personagens VRoid |

As texturas originais foram separadas dos modelos, para as duas árvores usarem a mesma casca. A geometria e o mapeamento UV não mudaram.


## VRoid

Personagens de quem joga, atendentes e senhora do banco, do pacote [VRoid Studio CC0 models](https://opengameart.org/content/vroid-studio-cc0-models) (OpenGameArt), publicados pela VRoid/pixiv sob [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Os arquivos VRM 0.x foram mantidos, com MToon, contornos, expressões e molas de cabelo e roupa; só as texturas foram reduzidas (corpo e roupa a 1024 px, mapas de relevo a 512 px) e convertidas para webp.

| Arquivo em `personagens/vroid/` | Modelo original | Perfil |
|---|---|---|
| `fiel.vrm` | AvatarSample_E | Carla B. |
| `explorador.vrm` | Sakurada Fumiriya | Murilo V. |
| `cliente_mexicano.vrm` | Sendagaya Shino | Ana V. |
| `cliente_indiano.vrm` | AvatarSample_D | Isabela T. |
| `visitante.vrm` | AvatarSample_G | Visitante |
| `senhora.vrm` | Base_Female | senhora do banco (cabelo e roupa recoloridos no código) |

As atendentes dos restaurantes usam cópias de `cliente_mexicano.vrm` (Lupe) e `cliente_indiano.vrm` (Maya), com a gravata escurecida no código.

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

## Fonte

Modelo próprio do projeto, montado no código (`Fonte.jsx`): degraus e bacia octogonal torneados, e a coluna com duas taças torneada a partir de um desenho próprio, guardado como perfil em `fontePerfil.js`. A água também é feita no código (`Agua.jsx` e `aguaShaders.js`): superfície transparente que reflete o panorama do céu, filetes, respingos, moedas e a rede de luz no fundo.

As texturas ficam em `frontend/public/texturas/`, no formato webp.

| Arquivo | Uso na praça |
|---|---|
| `pedra.webp` | degraus, bacia, coluna e meio-fio, repetida a cada 1 m |
| `friso.webp` | friso esculpido em cada face da bacia |
| `anel.webp` | mosaico em volta da fonte, em cinco voltas inteiras |
| `pedra-relevo.webp`, `friso-relevo.webp`, `anel-relevo.webp` | mapas normais, calculados a partir das cores |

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

## Mesas, banquinhos e postes

Modelos próprios do projeto, montados no código. As pernas de ferro (`Mesa.jsx`) são extrudadas a partir de desenhos próprios, guardados em `pernas.js`, e usam a mesma madeira dos bancos. A coluna do poste (`Poste.jsx`) é torneada a partir do perfil em `postePerfil.js`; a lanterna é feita no código.

Os tufos de grama e as flores em volume (`Tufos.jsx`) também são feitos no código.

## Céu e restaurante mexicano

Imagens próprias do projeto, no formato webp, em `frontend/public/texturas/`. O prédio, a porta, as janelas, o telhado e os enfeites são montados no código (`Mexicano.jsx` e `MexicanoEnfeites.jsx`).

| Arquivo | Uso na praça |
|---|---|
| `ceu.webp` | panorama do céu e reflexo nos vidros |
| `mexicano/parede.webp` | reboco das paredes e do frontão |
| `mexicano/telha.webp` | telhado |
| `mexicano/porta.webp` | folhas da porta |
| `mexicano/azulejo.webp` | barrado, arco da porta e medalhão |
| `mexicano/interior.webp` | parede do fundo, vista pela porta e pelas janelas (laterais espelhadas para cobrir a largura) |

Os arquivos `-relevo.webp` são mapas normais calculados a partir das cores.

## Restaurante indiano, shopping e Clube FoodVille

Imagens próprias do projeto, no formato webp, em `frontend/public/texturas/`. As construções são montadas no código (`Indiano.jsx`, `Shopping.jsx` e `Clube.jsx`), com as peças comuns em `pecas.jsx`. Marcas, nomes e emblema são fictícios.

| Arquivo | Uso na praça |
|---|---|
| `indiano/parede.webp`, `indiano/friso.webp` | arenito, cornija, barrado e molduras |
| `indiano/trelica.webp` | recorte das treliças (branco é pedra) |
| `indiano/porta.webp`, `indiano/interior.webp` | folhas da porta e parede do fundo |
| `shopping/parede.webp` | revestimento de pedra |
| `shopping/interior.webp`, `shopping/vitrine.webp` | átrio de dois andares e vitrines |
| `clube/parede.webp`, `clube/porta.webp` | lambris e folhas da porta |
| `clube/interior.webp`, `clube/cupom.webp` | parede do fundo e cupons pendurados |

Os arquivos `-relevo.webp` são mapas normais calculados a partir das cores.

## Totens

Imagens próprias do projeto, em `frontend/public/texturas/totens/`: `<loja>-moldura.webp` (corpo do totem, extrudado a partir do contorno em `totemFormas.js`) e `<loja>.webp` (publicidade da tela). Os textos são escritos no código.


## Senhora e pombos

A senhora do banco é o VRoid `senhora.vrm`, com a animação sentada da Universal Animation Library; o movimento de jogar migalhas é feito no código, girando o braço direito (`Senhora.jsx`). Os pombos e as migalhas são feitos no código (`Pombos.jsx`).

## Marca

O logo, o símbolo (`frontend/public/marca/`), o favicon, o ícone de atalho e o emblema do Clube FoodVille vêm da identidade própria do projeto. As fontes Merriweather e Montserrat (licença OFL) são instaladas pelo npm.

## Som

Os sons tocam em repetição, somados, em `useSons.js`. O volume passa pela Web Audio API, que também funciona no Safari do celular.

| Arquivo em `frontend/public/sons/` | Uso na praça | Origem |
|---|---|---|
| `ambiente.mp3` | ambiente da praça, no mesmo volume em todo lugar | arquivo `robertomikihiro-ambiente-plaza-01-460479.mp3` |
| `fonte.mp3` | água da fonte, mais alta perto dela | "Small Fountain", do usuário freesound_community no [Pixabay](https://pixabay.com/sound-effects/), sob a licença de conteúdo do Pixabay |
| `pombos.mp3` | pombos, mais altos perto deles | arquivo `bird.mp3` |
