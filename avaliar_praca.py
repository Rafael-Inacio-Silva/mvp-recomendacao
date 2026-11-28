"""Avaliação da recomendação da praça: as 3 semanas de treino montam o índice, e a semana de teste mostra o acerto.

Para cada cliente da amostra, conta como acerto quando algum restaurante em que ele pediu na semana de teste
estava entre os recomendados.
"""

import numpy as np
import pandas as pd

from dados_praca import carregar_tabelas
from modelo.praca import LIMITES, METODOS, montar_indice, recomendar
from pipeline.base_ficticia import PASTA_FICTICIA

AMOSTRA = 3000
SEMENTE = 2026
TAMANHO_PAINEL = sum(LIMITES.values())


def preparar():
    restaurantes, _, pedidos = carregar_tabelas()
    treino = pedidos[pedidos["conjunto"] == "treino"]
    teste = pedidos[pedidos["conjunto"] == "teste"]
    indice = montar_indice(treino, restaurantes)

    # Restaurantes (posições) de cada cliente no teste, separados entre já visitados no treino e novos
    visitados = treino.groupby("id_cliente")["id_restaurante"].agg(lambda r: set(r - 1))
    no_teste = teste.groupby("id_cliente")["id_restaurante"].agg(lambda r: set(r - 1))
    clientes = no_teste.index.intersection(visitados.index)
    amostra = np.random.default_rng(SEMENTE).choice(clientes, size=min(AMOSTRA, len(clientes)), replace=False)
    casos = [
        {
            "id_cliente": int(cliente),
            "bairro": indice["bairro_do_cliente"][cliente],
            "repetidos": no_teste[cliente] & visitados[cliente],
            "novos": no_teste[cliente] - visitados[cliente],
            "visitados": visitados[cliente],
        }
        for cliente in amostra
    ]
    return indice, treino, casos


def mais_pedidos(pedidos, quantidade):
    return set(pedidos["id_restaurante"].value_counts().head(quantidade).index - 1)


def posicoes(cards):
    return {card["posicao_indice"] for card in cards}


def avaliar(indice, treino, casos):
    da_cidade = mais_pedidos(treino, TAMANHO_PAINEL)
    # Mesma regra de "Populares na sua região": restaurantes do bairro, pelos pedidos feitos nele
    do_bairro = {bairro: contagem.sort_values(ascending=False, kind="stable") for bairro, contagem in indice["por_bairro"].items()}

    painel = {nome: 0 for nome in ["10 mais pedidos da cidade", "10 mais pedidos do bairro", *[f"Painel ({m})" for m in METODOS], "Painel (item-item, sem a nota)"]}
    repeticao = {"Peça de novo (60% frequência + 40% nota)": 0, "Peça de novo (só a frequência)": 0}
    descoberta = {f"Você pode gostar ({m})": 0 for m in METODOS}
    descoberta["4 mais pedidos do bairro ainda não visitados"] = 0
    com_repeticao = com_novos = 0

    for caso in casos:
        pedidos_teste = caso["repetidos"] | caso["novos"]
        ranking_bairro = do_bairro[caso["bairro"]].index - 1
        painel["10 mais pedidos da cidade"] += bool(da_cidade & pedidos_teste)
        painel["10 mais pedidos do bairro"] += bool(set(ranking_bairro[:TAMANHO_PAINEL]) & pedidos_teste)

        grupos = {metodo: recomendar(indice, caso["id_cliente"], caso["bairro"], metodo) for metodo in METODOS}
        for metodo, grupo in grupos.items():
            painel[f"Painel ({metodo})"] += bool(set().union(*map(posicoes, grupo.values())) & pedidos_teste)
        so_sinal = recomendar(indice, caso["id_cliente"], caso["bairro"], "item-item", peso_sinal=100)
        painel["Painel (item-item, sem a nota)"] += bool(set().union(*map(posicoes, so_sinal.values())) & pedidos_teste)

        if caso["repetidos"]:
            com_repeticao += 1
            repeticao["Peça de novo (60% frequência + 40% nota)"] += bool(posicoes(grupos["item-item"]["peca_de_novo"]) & caso["repetidos"])
            repeticao["Peça de novo (só a frequência)"] += bool(posicoes(so_sinal["peca_de_novo"]) & caso["repetidos"])
        if caso["novos"]:
            com_novos += 1
            for metodo in METODOS:
                descoberta[f"Você pode gostar ({metodo})"] += bool(posicoes(grupos[metodo]["voce_pode_gostar"]) & caso["novos"])
            nao_visitados = [p for p in ranking_bairro if p not in caso["visitados"]][: LIMITES["voce_pode_gostar"]]
            descoberta["4 mais pedidos do bairro ainda não visitados"] += bool(set(nao_visitados) & caso["novos"])

    linhas = [("Painel completo", nome, acertos, len(casos)) for nome, acertos in painel.items()]
    linhas += [("Pedidos em restaurantes já visitados", nome, acertos, com_repeticao) for nome, acertos in repeticao.items()]
    linhas += [("Pedidos em restaurantes novos", nome, acertos, com_novos) for nome, acertos in descoberta.items()]
    resultado = pd.DataFrame(linhas, columns=["avaliacao", "forma", "acertos", "clientes"])
    resultado["acerto_%"] = (100 * resultado["acertos"] / resultado["clientes"]).round(1)
    return resultado


def executar():
    indice, treino, casos = preparar()
    print(f"Clientes avaliados: {len(casos)} (amostra dos que pediram no treino e no teste)")
    resultado = avaliar(indice, treino, casos)
    for avaliacao, grupo in resultado.groupby("avaliacao", sort=False):
        print(f"\n=== {avaliacao} ({grupo['clientes'].iloc[0]} clientes) ===")
        print(grupo[["forma", "acertos", "acerto_%"]].to_string(index=False))
    resultado.to_csv(f"{PASTA_FICTICIA}/avaliacao.csv", index=False)
    print(f"\nResultado salvo em {PASTA_FICTICIA}/avaliacao.csv")


if __name__ == "__main__":
    executar()
