"""Gera a base fictícia de pedidos de São Paulo a partir da base da Meituan (ver dados/garfo_certo/README.md)."""

import os

import pandas as pd

from pipeline.base_ficticia import (
    PASTA_FICTICIA,
    PASTA_ORIGINAL,
    atribuir_culinarias,
    carregar_pedidos,
    carregar_restaurantes,
    gerador_aleatorio,
    mapear_bairros,
    montar_base,
    mostrar_base,
    mostrar_culinarias,
    mostrar_visao_geral,
    proporcoes_de_sao_paulo,
)
from pipeline.nomes_ficticios import distribuir_nomes, gerar_nomes, nomes_proibidos, quantidades_necessarias

ARQUIVO_NOMES = f"{PASTA_FICTICIA}/nomes_ficticios.csv"


def executar():
    if not os.path.exists(f"{PASTA_ORIGINAL}/orders_train.txt"):
        raise SystemExit(f"Base original não encontrada em {PASTA_ORIGINAL} (ver {PASTA_FICTICIA}/README.md); a base fictícia já vem no repositório.")
    gerador = gerador_aleatorio()

    # Etapa 1: carregamento
    pedidos = carregar_pedidos()
    restaurantes = carregar_restaurantes(pedidos)
    mostrar_visao_geral(pedidos, restaurantes)

    # Etapa 2: áreas viram bairros de São Paulo
    print("\n=== Etapa 2: bairros ===\n")
    bairros = mapear_bairros(pedidos)
    print(pd.Series(bairros).to_string())

    # Etapa 3: culinárias na proporção do catálogo real de São Paulo
    proporcoes = proporcoes_de_sao_paulo()
    restaurantes["culinaria"] = atribuir_culinarias(restaurantes, proporcoes, gerador, pedidos["wm_poi_id"].value_counts())
    mostrar_culinarias(restaurantes["culinaria"], proporcoes)

    # Etapa 4: nomes fictícios, gerados por LLM só na primeira execução
    salvos = gerar_nomes(quantidades_necessarias(restaurantes), ARQUIVO_NOMES, nomes_proibidos())
    nomes = distribuir_nomes(restaurantes, salvos, gerador)

    # Etapa 5: base fictícia
    tabela_restaurantes, tabela_clientes, tabela_pedidos = montar_base(pedidos, restaurantes, nomes, bairros, gerador)
    mostrar_base(tabela_restaurantes, tabela_clientes, tabela_pedidos)

    tabela_restaurantes.to_csv(f"{PASTA_FICTICIA}/restaurantes.csv", index=False)
    tabela_clientes.to_csv(f"{PASTA_FICTICIA}/clientes.csv", index=False)
    tabela_pedidos.to_csv(f"{PASTA_FICTICIA}/pedidos.csv.gz", index=False)
    tamanho = sum(os.path.getsize(f"{PASTA_FICTICIA}/{arquivo}") for arquivo in ("restaurantes.csv", "clientes.csv", "pedidos.csv.gz"))
    print(f"\nBase fictícia salva em {PASTA_FICTICIA} ({tamanho / 1e6:.1f} MB)")


if __name__ == "__main__":
    executar()
