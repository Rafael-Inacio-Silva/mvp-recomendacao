"""Serviço da praça virtual: bairros, lojas visitáveis, clientes de exemplo e recomendações em três grupos."""

import numpy as np

from dados_praca import BaseIndisponivel, carregar_praca
from modelo.praca import METODO_PADRAO, PONTOS_AVALIACAO, PONTOS_SINAL, montar_card, recomendar, vizinho_parecido
from modelo.validacao_praca import validar_consulta
from pipeline.base_ficticia import BAIRROS
from servicos.erros import EntradaInvalida, Indisponivel, NaoEncontrado, com_mensagens, erro

TITULOS = {
    "peca_de_novo": "Peça de novo",
    "voce_pode_gostar": "Você pode gostar",
    "populares_na_regiao": "Populares na sua região",
}
MAXIMO_HISTORICO = 20


def carregar():
    try:
        return carregar_praca()
    except BaseIndisponivel:
        raise Indisponivel([erro("praca", "unavailable", "A base da praça ainda não foi gerada.")])


def listar_bairros():
    """Bairros atendidos, com os restaurantes de cada um e os pedidos feitos neles por clientes do bairro."""
    indice = carregar()
    restaurantes = indice["restaurantes"]["bairro"].value_counts()
    return [
        {
            "bairro": bairro,
            "restaurantes": int(restaurantes.get(bairro, 0)),
            "pedidos": int(indice["por_bairro"][bairro].sum()) if bairro in indice["por_bairro"] else 0,
        }
        for bairro in BAIRROS
    ]


def listar_lojas():
    """As duas fachadas visitáveis: o restaurante da base ligado a cada loja e o caminho do cardápio."""
    indice = carregar()
    restaurantes = indice["restaurantes"]
    lojas = restaurantes[restaurantes["loja"].notna()]
    return [
        {
            "loja": linha["loja"],
            "id_restaurante": int(linha["id_restaurante"]),
            "nome": linha["nome"],
            "culinaria": linha["culinaria"],
            "bairro": linha["bairro"],
            "nota_media": None if np.isnan(linha["nota"]) else float(linha["nota"]),
            "nota_ponderada": round(float(indice["nota_ponderada"][posicao]), 2),
            "pedidos": int(indice["pedidos_por_restaurante"][posicao]),
            "cardapio": f"/api/lojas/{linha['loja']}/cardapio",
        }
        for posicao, linha in lojas.iterrows()
    ]


def resumo_do_cliente(indice, id_cliente):
    linha = indice["frequencia"].getrow(id_cliente - 1)
    cliente = indice["clientes"].loc[id_cliente]
    return {
        "id_cliente": id_cliente,
        "nome": cliente["nome"],
        "bairro": cliente["bairro"],
        "pedidos": int(linha.data.sum()),
        "restaurantes_visitados": int(linha.nnz),
    }


def buscar_cliente(indice, id_cliente):
    if id_cliente not in indice["clientes"].index:
        raise NaoEncontrado([erro("id_cliente", "not_found", "Cliente não encontrado.")])


def ver_cliente(id_cliente):
    """Resumo e histórico do cliente: restaurantes em que pediu, do mais para o menos pedido."""
    indice = carregar()
    buscar_cliente(indice, id_cliente)
    linha = indice["frequencia"].getrow(id_cliente - 1)
    ordem = np.lexsort((linha.indices, -linha.data))[:MAXIMO_HISTORICO]
    restaurantes = indice["restaurantes"]
    historico = [
        {
            "id_restaurante": int(restaurantes.at[linha.indices[i], "id_restaurante"]),
            "nome": restaurantes.at[linha.indices[i], "nome"],
            "culinaria": restaurantes.at[linha.indices[i], "culinaria"],
            "pedidos": int(linha.data[i]),
        }
        for i in ordem
    ]
    return {"ok": True, "cliente": resumo_do_cliente(indice, id_cliente), "historico": historico}


def clientes_de_exemplo():
    """Perfis diferentes para testar a praça, escolhidos sempre do mesmo jeito a partir do histórico."""
    indice = carregar()
    frequencia = indice["frequencia"]
    pedidos = np.asarray(frequencia.sum(axis=1)).ravel()
    distintos = np.diff(frequencia.indptr)
    maior = frequencia.max(axis=1).toarray().ravel()

    def melhor(criterio, filtro):
        candidatos = np.flatnonzero(filtro)
        return int(candidatos[np.argmax(criterio[candidatos])]) + 1

    escolhas = [
        ("fiel", "pede quase sempre no mesmo restaurante", melhor(maior / np.maximum(pedidos, 1) + pedidos / 1e4, (pedidos >= 8) & (maior / np.maximum(pedidos, 1) >= 0.6))),
        ("explorador", "pede em muitos restaurantes diferentes", melhor(distintos + pedidos / 1e4, pedidos >= 8)),
    ]
    for loja in listar_lojas():
        coluna = frequencia[:, loja["id_restaurante"] - 1].tocoo()
        if coluna.nnz:
            # Quem mais pediu na loja; empate, o menor número de cliente
            ordem = np.lexsort((coluna.row, -coluna.data))
            cliente = int(coluna.row[ordem[0]]) + 1
            escolhas.append((f"cliente_{loja['loja']}", f"já pediu na {loja['nome']}", cliente))

    exemplos = [{"perfil": perfil, "descricao": descricao, **resumo_do_cliente(indice, cliente)} for perfil, descricao, cliente in escolhas]
    exemplos.append({"perfil": "visitante", "descricao": "ainda não fez pedidos", "id_cliente": None, "nome": None, "bairro": BAIRROS[0], "pedidos": 0, "restaurantes_visitados": 0})
    return exemplos


def gosto_parecido(indice, id_cliente):
    """Um cliente de gosto parecido (user-user) e o que ele pede que este ainda não experimentou."""
    achado = vizinho_parecido(indice, id_cliente) if id_cliente is not None else None
    if achado is None:
        return None
    restaurantes = indice["restaurantes"]

    def resumo(posicao):
        linha = restaurantes.iloc[posicao]
        return {
            "id_restaurante": int(linha["id_restaurante"]),
            "nome": linha["nome"],
            "culinaria": linha["culinaria"],
            "bairro": linha["bairro"],
            "nota_media": None if np.isnan(linha["nota"]) else float(linha["nota"]),
            "loja": linha["loja"] if isinstance(linha["loja"], str) else None,
        }

    return {
        "nome": indice["clientes"].at[achado["id_cliente"], "nome"],
        "em_comum": [resumo(posicao) for posicao in achado["em_comum"]],
        "novidades": [{**resumo(posicao), "pedidos_dele": quantos} for posicao, quantos in achado["novidades"]],
    }


def recomendar_na_praca(corpo):
    """Valida a consulta e devolve os grupos ordenados, com os pontos e o motivo de cada restaurante."""
    indice = carregar()
    verificacao = validar_consulta(corpo, BAIRROS)
    if not verificacao["ok"]:
        raise EntradaInvalida(com_mensagens(verificacao["errors"]))

    id_cliente = verificacao["value"]["id_cliente"]
    if id_cliente is not None:
        buscar_cliente(indice, id_cliente)
    bairro = verificacao["value"]["bairro"] or indice["clientes"].at[id_cliente, "bairro"]

    grupos = recomendar(indice, id_cliente, bairro, METODO_PADRAO)
    resposta_grupos = [
        {
            "grupo": grupo,
            "titulo": TITULOS[grupo],
            "restaurantes": [montar_card(indice, card, posicao, bairro) for posicao, card in enumerate(cards, start=1)],
        }
        for grupo, cards in grupos.items()
        # Visitante sem histórico: só Populares na sua região (RN-P03)
        if id_cliente is not None or grupo == "populares_na_regiao"
    ]

    parametros = indice["parametros"]
    return {
        "gosto_parecido": gosto_parecido(indice, id_cliente),
        "ok": True,
        "cliente": resumo_do_cliente(indice, id_cliente) if id_cliente is not None else None,
        "bairro": bairro,
        "bairro_informado": verificacao["value"]["bairro"] is not None,
        "grupos": resposta_grupos,
        "calculo": {
            "pontos_sinal": PONTOS_SINAL,
            "pontos_avaliacao": PONTOS_AVALIACAO,
            "pontuacao": "pontos_sinal + pontos_avaliacao, com cada parte arredondada para uma casa",
            "sinal": {
                "peca_de_novo": "frequência: pedidos do cliente no restaurante ÷ maior número de pedidos dele num restaurante",
                "voce_pode_gostar": "afinidade: semelhança com o histórico do cliente ÷ maior afinidade entre os candidatos",
                "populares_na_regiao": "popularidade: pedidos feitos no bairro ÷ os do restaurante mais pedido do bairro",
            },
            "metodo_voce_pode_gostar": METODO_PADRAO,
            "nota_ponderada": {
                "formula": "(v × R + m × C) ÷ (v + m)",
                "R": "nota média do restaurante",
                "v": "pedidos distintos do restaurante, no lugar do número de avaliações",
                "C": parametros["media_da_cidade"],
                "m": parametros["confianca_m"],
                "nota_sem_avaliacao": parametros["nota_sem_avaliacao"],
            },
            "regiao": "restaurantes localizados no bairro informado (bairro de restaurantes.csv), contando só os pedidos feitos nesse bairro (bairro de pedidos.csv.gz)",
        },
        "limitacoes": [
            "A base não tem o número de avaliações de cada restaurante: quantidade_avaliacoes vem nula, e a nota ponderada usa os pedidos distintos do restaurante no lugar dele.",
            f"Restaurante sem avaliação vem com nota_media nula e entra no cálculo com a nota de referência {parametros['nota_sem_avaliacao']} (1º quartil das notas).",
            "Base fictícia: o comportamento dos pedidos vem da base pública da Meituan (Pequim, 2021); nomes, bairros, culinárias e datas são fictícios.",
        ],
    }
