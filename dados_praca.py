"""Base da praça virtual (dados/garfo_certo) carregada uma vez e mantida em memória com o índice da recomendação."""

import os
from functools import lru_cache

import pandas as pd

from modelo.praca import montar_indice
from pipeline.base_ficticia import BAIRROS, PASTA_FICTICIA

ARQUIVOS = ("restaurantes.csv", "clientes.csv", "pedidos.csv.gz")
COLUNAS_PEDIDOS = ["id_pedido", "id_cliente", "id_restaurante", "bairro", "conjunto"]


class BaseIndisponivel(Exception):
    """A base fictícia ainda não foi gerada."""


def carregar_tabelas(pasta=PASTA_FICTICIA):
    """Restaurantes, clientes e pedidos; dos pedidos, só as colunas usadas na recomendação."""
    faltando = [arquivo for arquivo in ARQUIVOS if not os.path.exists(f"{pasta}/{arquivo}")]
    if faltando:
        raise BaseIndisponivel(f"arquivos não encontrados em {pasta}: {', '.join(faltando)}")
    restaurantes = pd.read_csv(f"{pasta}/restaurantes.csv")
    clientes = pd.read_csv(f"{pasta}/clientes.csv")
    pedidos = pd.read_csv(
        f"{pasta}/pedidos.csv.gz",
        usecols=COLUNAS_PEDIDOS,
        dtype={"bairro": pd.CategoricalDtype(BAIRROS), "conjunto": "category"},
    )
    return restaurantes, clientes, pedidos


@lru_cache(maxsize=1)
def carregar_praca():
    """Índice com todo o histórico, usado pela API."""
    restaurantes, clientes, pedidos = carregar_tabelas()
    indice = montar_indice(pedidos, restaurantes)
    indice["clientes"] = clientes.set_index("id_cliente")
    return indice
