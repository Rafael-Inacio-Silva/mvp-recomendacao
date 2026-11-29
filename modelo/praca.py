"""Recomendação da praça virtual: Peça de novo, Você pode gostar e Populares na sua região, com nota ponderada."""

import numpy as np
import pandas as pd
from scipy import sparse

# Tamanho de cada grupo (RN-P01 a RN-P03)
LIMITES = {"peca_de_novo": 4, "voce_pode_gostar": 4, "populares_na_regiao": 2}
# Pontos do sinal do grupo e da avaliação (RN-P04)
PONTOS_SINAL = 60
PONTOS_AVALIACAO = 40
NOTA_MAXIMA = 5
# Você pode gostar: mínimo de clientes diferentes no restaurante e vizinhos do user-user (RN-P02)
MINIMO_CLIENTES = 5
VIZINHOS = 50
METODOS = ("item-item", "user-user")
METODO_PADRAO = "item-item"


def nota_ponderada(nota, pedidos, media, confianca, nota_sem_avaliacao):
    """Nota no estilo IMDb (RN-P05): (v × R + m × C) ÷ (v + m); sem avaliação, o valor de referência."""
    ponderada = (pedidos * nota + confianca * media) / (pedidos + confianca)
    return np.where(np.isnan(nota), nota_sem_avaliacao, ponderada)


def montar_indice(pedidos, restaurantes):
    """Estruturas usadas na recomendação, calculadas uma vez a partir do histórico.

    `pedidos` tem id_pedido, id_cliente, id_restaurante e bairro; os identificadores vão de 1 a n.
    """
    restaurantes = restaurantes.sort_values("id_restaurante").reset_index(drop=True)
    # Um pedido conta uma vez só, mesmo quando aparece em mais de uma linha
    pedidos = pedidos.drop_duplicates("id_pedido")
    total_restaurantes = len(restaurantes)
    total_clientes = int(pedidos["id_cliente"].max())

    # Pedidos distintos de cada cliente em cada restaurante
    pares = pedidos.groupby(["id_cliente", "id_restaurante"]).size()
    linhas = pares.index.get_level_values(0).to_numpy() - 1
    colunas = pares.index.get_level_values(1).to_numpy() - 1
    frequencia = sparse.csr_matrix((pares.to_numpy(), (linhas, colunas)), shape=(total_clientes, total_restaurantes))
    pediu = (frequencia > 0).astype(np.float32).tocsr()

    # Cosseno entre restaurantes (colunas) para o item-item
    clientes_por_restaurante = np.asarray(pediu.sum(axis=0)).ravel()
    normas = np.sqrt(clientes_por_restaurante)
    normas[normas == 0] = 1
    semelhanca = (pediu.T @ pediu).toarray().astype(np.float32, copy=False)
    semelhanca /= normas[:, None]
    semelhanca /= normas[None, :]
    np.fill_diagonal(semelhanca, 0)

    # Nota ponderada: o número de pedidos substitui o número de avaliações, que a base não tem
    pedidos_por_restaurante = pedidos.groupby("id_restaurante").size().reindex(restaurantes["id_restaurante"], fill_value=0).to_numpy()
    notas = restaurantes["nota"].to_numpy(dtype=float)
    media = float(np.nanmean(notas))
    confianca = float(np.median(pedidos_por_restaurante[pedidos_por_restaurante > 0]))
    nota_sem_avaliacao = float(np.nanquantile(notas, 0.25))
    ponderadas = nota_ponderada(notas, pedidos_por_restaurante, media, confianca, nota_sem_avaliacao)

    # Populares de cada bairro: restaurantes do bairro, com os pedidos distintos feitos nele (RN-P03)
    # Comparação pelos códigos da categoria, sem criar textos para cada pedido
    bairro_do_pedido = pedidos["bairro"].astype("category")
    codigo_do_restaurante = pd.Categorical(restaurantes["bairro"], categories=bairro_do_pedido.cat.categories).codes
    codigos = bairro_do_pedido.cat.codes.to_numpy()
    locais = pedidos[(codigos >= 0) & (codigos == codigo_do_restaurante[pedidos["id_restaurante"].to_numpy() - 1])]
    por_bairro = locais.groupby(["bairro", "id_restaurante"], observed=True).size()
    # Bairro mais comum nos pedidos de cada cliente, usado quando ele não informa o bairro
    contagem = pedidos.groupby(["id_cliente", "bairro"], observed=True).size().reset_index(name="pedidos")
    contagem = contagem.sort_values(["id_cliente", "pedidos", "bairro"], ascending=[True, False, True])
    bairro_do_cliente = contagem.drop_duplicates("id_cliente").set_index("id_cliente")["bairro"].astype(str)

    return {
        "restaurantes": restaurantes,
        "frequencia": frequencia,
        "pediu": pediu,
        "normas_clientes": np.sqrt(np.asarray(pediu.sum(axis=1)).ravel()),
        "clientes_por_restaurante": clientes_por_restaurante,
        "semelhanca": semelhanca,
        "pedidos_por_restaurante": pedidos_por_restaurante,
        "nota_ponderada": ponderadas,
        "por_bairro": {bairro: grupo.droplevel(0) for bairro, grupo in por_bairro.groupby(level=0)},
        "bairro_do_cliente": bairro_do_cliente,
        "parametros": {
            "media_da_cidade": round(media, 2),
            "confianca_m": confianca,
            "nota_sem_avaliacao": round(nota_sem_avaliacao, 2),
        },
    }


def historico_do_cliente(indice, id_cliente):
    """Restaurantes (posições) e pedidos distintos do cliente em cada um; vazio para visitante."""
    if id_cliente is None or id_cliente > indice["frequencia"].shape[0]:
        return np.array([], dtype=int), np.array([], dtype=int)
    linha = indice["frequencia"].getrow(id_cliente - 1)
    return linha.indices, linha.data


# ---------------------------------------------------------------- sinais de cada grupo


def afinidade_item_item(indice, visitados):
    """Maior semelhança de cada restaurante com algum restaurante do histórico, e qual deles a sustenta."""
    if len(visitados) == 0:
        return np.zeros(indice["semelhanca"].shape[0]), np.zeros(indice["semelhanca"].shape[0], dtype=int)
    linhas = indice["semelhanca"][visitados]
    return linhas.max(axis=0), visitados[linhas.argmax(axis=0)]


def afinidade_user_user(indice, id_cliente, vizinhos=VIZINHOS):
    """Parte da semelhança dos clientes mais parecidos que vem de quem pediu em cada restaurante."""
    pediu = indice["pediu"]
    total = pediu.shape[1]
    if id_cliente is None or id_cliente > pediu.shape[0]:
        return np.zeros(total), np.zeros(total, dtype=int)

    posicao = id_cliente - 1
    linha = pediu.getrow(posicao)
    normas = indice["normas_clientes"]
    semelhancas = np.asarray((pediu @ linha.T).todense()).ravel() / (normas * normas[posicao] + 1e-12)
    semelhancas[posicao] = 0

    vizinhos = min(vizinhos, len(semelhancas) - 1)
    mais_parecidos = np.argpartition(-semelhancas, vizinhos)[:vizinhos]
    mais_parecidos = mais_parecidos[semelhancas[mais_parecidos] > 0]
    if len(mais_parecidos) == 0:
        return np.zeros(total), np.zeros(total, dtype=int)
    pesos = semelhancas[mais_parecidos]
    escolhas = pediu[mais_parecidos]
    afinidade = np.asarray(escolhas.T @ pesos).ravel() / pesos.sum()
    quantos = np.asarray(escolhas.sum(axis=0)).ravel().astype(int)
    return afinidade, quantos


def vizinho_parecido(indice, id_cliente, em_comum=3, novidades=2):
    """O cliente mais parecido que já pediu em algum restaurante novo para este.

    Prefere quem tem pelo menos 2 restaurantes em comum. É só informativo: não muda os três grupos.
    """
    pediu = indice["pediu"]
    if id_cliente is None or id_cliente > pediu.shape[0]:
        return None
    posicao = id_cliente - 1
    linha = pediu.getrow(posicao)
    if linha.nnz == 0:
        return None
    normas = indice["normas_clientes"]
    juntos = np.asarray((pediu @ linha.T).todense()).ravel()
    semelhancas = juntos / (normas * normas[posicao] + 1e-12)
    semelhancas[posicao] = 0
    total_de_cada = np.asarray(pediu.sum(axis=1)).ravel()
    # Só quem tem algo em comum e algum restaurante a mais
    candidatos = np.flatnonzero((semelhancas > 0) & (total_de_cada > juntos))
    if len(candidatos) == 0:
        return None
    fortes = candidatos[juntos[candidatos] >= 2]
    if len(fortes):
        candidatos = fortes
    escolhido = candidatos[np.lexsort((candidatos, -semelhancas[candidatos]))[0]]

    meus = set(linha.indices)
    frequencia = indice["frequencia"].getrow(escolhido)
    dele = sorted(zip(frequencia.indices, frequencia.data), key=lambda p: (-p[1], -indice["nota_ponderada"][p[0]], p[0]))
    return {
        "id_cliente": int(escolhido) + 1,
        "em_comum": [int(i) for i, _ in dele if i in meus][:em_comum],
        "novidades": [(int(i), int(q)) for i, q in dele if i not in meus][:novidades],
    }


# ---------------------------------------------------------------- pontuação e montagem dos grupos


def pontuar(indice, posicoes, sinais):
    """Pontos do sinal (até 60) e da avaliação (até 40); o total é a soma dos pontos exibidos (RN-P04)."""
    pontos_sinal = np.round(PONTOS_SINAL * sinais, 1)
    pontos_avaliacao = np.round(PONTOS_AVALIACAO * indice["nota_ponderada"][posicoes] / NOTA_MAXIMA, 1)
    return pontos_sinal, pontos_avaliacao, np.round(pontos_sinal + pontos_avaliacao, 1)


def ordenar(indice, grupo, posicoes, sinais, limite, peso_sinal=PONTOS_SINAL):
    """Os `limite` melhores candidatos pela pontuação, com desempate pela nota ponderada."""
    if len(posicoes) == 0:
        return []
    pontos_sinal, pontos_avaliacao, total = pontuar(indice, posicoes, sinais)
    if peso_sinal != PONTOS_SINAL:
        # Só usado na avaliação, para medir o efeito da nota na ordem
        total = peso_sinal * sinais + (100 - peso_sinal) * indice["nota_ponderada"][posicoes] / NOTA_MAXIMA
    ordem = np.lexsort((posicoes, -indice["nota_ponderada"][posicoes], -total))[:limite]
    return [
        {
            "grupo": grupo,
            "posicao_indice": int(posicoes[i]),
            "sinal": float(sinais[i]),
            "pontos_sinal": float(pontos_sinal[i]),
            "pontos_avaliacao": float(pontos_avaliacao[i]),
            "pontuacao": float(round(pontos_sinal[i] + pontos_avaliacao[i], 1)),
        }
        for i in ordem
    ]


def peca_de_novo(indice, visitados, pedidos_do_cliente, peso_sinal=PONTOS_SINAL):
    """RN-P01: restaurantes já visitados; sinal = pedidos ali ÷ maior número de pedidos do cliente num restaurante."""
    if len(visitados) == 0:
        return []
    sinais = pedidos_do_cliente.astype(float) / pedidos_do_cliente.max()
    cards = ordenar(indice, "peca_de_novo", visitados, sinais, LIMITES["peca_de_novo"], peso_sinal)
    quantos = dict(zip(visitados, pedidos_do_cliente))
    for card in cards:
        card["pedidos_do_cliente"] = int(quantos[card["posicao_indice"]])
    return cards


def voce_pode_gostar(indice, id_cliente, visitados, metodo=METODO_PADRAO, excluir=(), peso_sinal=PONTOS_SINAL):
    """RN-P02: restaurantes novos para o cliente, pela afinidade do método escolhido."""
    if len(visitados) == 0:
        return []
    if metodo == "item-item":
        afinidade, apoio = afinidade_item_item(indice, visitados)
    else:
        afinidade, apoio = afinidade_user_user(indice, id_cliente)

    afinidade = afinidade.astype(float)
    elegivel = (afinidade > 0) & (indice["clientes_por_restaurante"] >= MINIMO_CLIENTES)
    elegivel[visitados] = False
    elegivel[list(excluir)] = False
    # Outra unidade de uma rede em que o cliente já pediu não é um restaurante novo para ele
    redes = indice["restaurantes"]["rede"]
    redes_visitadas = set(redes.iloc[visitados].dropna())
    elegivel &= ~redes.isin(redes_visitadas).to_numpy()
    posicoes = np.flatnonzero(elegivel)
    if len(posicoes) == 0:
        return []
    sinais = afinidade[posicoes] / afinidade[posicoes].max()
    cards = ordenar(indice, "voce_pode_gostar", posicoes, sinais, LIMITES["voce_pode_gostar"], peso_sinal)
    for card in cards:
        card["metodo"] = metodo
        card["afinidade"] = float(afinidade[card["posicao_indice"]])
        if metodo == "item-item":
            card["apoio"] = int(apoio[card["posicao_indice"]])
        else:
            card["clientes_parecidos"] = int(apoio[card["posicao_indice"]])
    return cards


def populares_na_regiao(indice, bairro, excluir=(), limite=LIMITES["populares_na_regiao"], peso_sinal=PONTOS_SINAL):
    """RN-P03: restaurantes do bairro; sinal = pedidos feitos no bairro ÷ os do mais pedido do bairro."""
    contagem = indice["por_bairro"].get(bairro)
    if contagem is None or contagem.empty:
        return []
    maximo = contagem.max()
    contagem = contagem.drop([posicao + 1 for posicao in excluir], errors="ignore")
    posicoes = contagem.index.to_numpy() - 1
    sinais = contagem.to_numpy(dtype=float) / maximo
    cards = ordenar(indice, "populares_na_regiao", posicoes, sinais, limite, peso_sinal)
    for card in cards:
        card["pedidos_no_bairro"] = int(contagem.loc[card["posicao_indice"] + 1])
    return cards


def recomendar(indice, id_cliente, bairro, metodo=METODO_PADRAO, peso_sinal=PONTOS_SINAL):
    """Os três grupos já ordenados; o visitante sem histórico recebe só Populares na sua região (RN-P06)."""
    visitados, pedidos_do_cliente = historico_do_cliente(indice, id_cliente)
    grupos = {"peca_de_novo": peca_de_novo(indice, visitados, pedidos_do_cliente, peso_sinal)}
    mostrados = {card["posicao_indice"] for card in grupos["peca_de_novo"]}
    grupos["voce_pode_gostar"] = voce_pode_gostar(indice, id_cliente, visitados, metodo, mostrados, peso_sinal)
    mostrados |= {card["posicao_indice"] for card in grupos["voce_pode_gostar"]}
    grupos["populares_na_regiao"] = populares_na_regiao(indice, bairro, mostrados, peso_sinal=peso_sinal)
    return grupos


# ---------------------------------------------------------------- explicação


def formatar_numero(valor):
    return f"{valor:,}".replace(",", ".")


def motivo(indice, card, bairro):
    """Frase curta, montada só com os dados que sustentam a recomendação."""
    if card["grupo"] == "peca_de_novo":
        quantos = card["pedidos_do_cliente"]
        return f"Você já fez {quantos} pedidos aqui" if quantos > 1 else "Você já fez 1 pedido aqui"
    if card["grupo"] == "voce_pode_gostar":
        if card["metodo"] == "item-item":
            return f"Quem pede em {indice['restaurantes'].at[card['apoio'], 'nome']} também pede aqui"
        return f"{card['clientes_parecidos']} de {VIZINHOS} clientes com pedidos parecidos com os seus pedem aqui"
    quantos = card["pedidos_no_bairro"]
    return f"{formatar_numero(quantos)} pedidos feitos em {bairro}" if quantos > 1 else f"1 pedido feito em {bairro}"


def montar_card(indice, card, posicao, bairro):
    """Tudo o que o painel exibe de um restaurante recomendado."""
    restaurante = indice["restaurantes"].iloc[card["posicao_indice"]]
    nota = restaurante["nota"]
    loja = restaurante.get("loja")
    return {
        "id_restaurante": int(restaurante["id_restaurante"]),
        "nome": restaurante["nome"],
        "culinaria": restaurante["culinaria"],
        "bairro": restaurante["bairro"],
        "grupo": card["grupo"],
        "posicao": posicao,
        "nota_media": None if pd.isna(nota) else float(nota),
        "avaliado": not pd.isna(nota),
        # A base não tem o número de avaliações; a confiança da nota usa os pedidos do restaurante
        "quantidade_avaliacoes": None,
        "pedidos_do_restaurante": int(indice["pedidos_por_restaurante"][card["posicao_indice"]]),
        "nota_ponderada": round(float(indice["nota_ponderada"][card["posicao_indice"]]), 2),
        "metodo": card.get("metodo"),
        "sinal": round(card["sinal"], 4),
        "pontos_sinal": card["pontos_sinal"],
        "pontos_avaliacao": card["pontos_avaliacao"],
        "pontuacao": card["pontuacao"],
        "motivo": motivo(indice, card, bairro),
        "loja": None if pd.isna(loja) else loja,
    }
