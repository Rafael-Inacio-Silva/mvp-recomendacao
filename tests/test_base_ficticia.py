"""Testes da base fictícia de pedidos de São Paulo."""

import os
from functools import cache

import numpy as np
import pandas as pd
import pytest

from lojas import LOJAS
from pipeline.base_ficticia import (
    BAIRROS,
    PASTA_FICTICIA,
    SEM_MARCA,
    atribuir_culinarias,
    converter_datas,
    normalizar,
)
from pipeline.nomes_ficticios import CATALOGO_REAL

precisa_da_base = pytest.mark.skipif(
    not os.path.exists(f"{PASTA_FICTICIA}/pedidos.csv.gz"),
    reason="execute preparar_base_ficticia.py antes",
)


@cache
def base():
    return (
        pd.read_csv(f"{PASTA_FICTICIA}/restaurantes.csv"),
        pd.read_csv(f"{PASTA_FICTICIA}/clientes.csv"),
        pd.read_csv(f"{PASTA_FICTICIA}/pedidos.csv.gz", dtype={"faixa_valor": "string"}),
    )


def test_datas_mantem_dia_da_semana_e_somam_uma_hora():
    # 01/03/2021, segunda-feira, 11h30 em Pequim (03h30 UTC)
    original = pd.Series([pd.Timestamp("2021-03-01 03:30", tz="UTC").timestamp()])
    convertida = converter_datas(original)[0]
    assert convertida == pd.Timestamp("2026-10-26 12:30")
    assert convertida.day_of_week == 0


def test_culinaria_segue_a_categoria_e_a_rede():
    restaurantes = pd.DataFrame({
        "primary_third_tag_name": ["1", "1", "1", "2", "未知", "未知"],
        "poi_brand_id": [SEM_MARCA, SEM_MARCA, 50, 50, SEM_MARCA, SEM_MARCA],
    })
    proporcoes = pd.Series({"Lanches": 0.5, "Pizza": 0.3, "Japonesa": 0.2})
    culinarias = atribuir_culinarias(restaurantes, proporcoes, np.random.default_rng(0))

    # A maior categoria vai para a maior culinária, e a rede fica com uma culinária só
    assert culinarias[0] == culinarias[1] == "Lanches"
    assert culinarias[2] == culinarias[3]
    assert culinarias.notna().all()


@precisa_da_base
def test_pedidos_ligam_clientes_e_restaurantes_existentes():
    restaurantes, clientes, pedidos = base()
    assert pedidos["id_pedido"].is_unique
    assert pedidos["id_cliente"].isin(clientes["id_cliente"]).all()
    assert pedidos["id_restaurante"].isin(restaurantes["id_restaurante"]).all()
    assert set(pedidos["conjunto"]) == {"treino", "teste"}


@precisa_da_base
def test_bairros_e_datas_ficticios():
    restaurantes, clientes, pedidos = base()
    assert set(pedidos["bairro"]) == set(BAIRROS)
    assert restaurantes["bairro"].isin(BAIRROS).all()
    assert clientes["bairro"].isin(BAIRROS).all()
    # 4 semanas a partir de 26/10/2026, com 1 hora a mais (o último pedido de domingo pode passar da meia-noite)
    assert pedidos["data_hora"].min() >= "2026-10-26" and pedidos["data_hora"].max() < "2026-11-23 01:00"
    # O teste é a última semana, depois de todo o treino
    assert pedidos.loc[pedidos["conjunto"] == "treino", "data_hora"].max() < pedidos.loc[pedidos["conjunto"] == "teste", "data_hora"].min()


@precisa_da_base
@pytest.mark.skipif(not os.path.exists(CATALOGO_REAL), reason="catálogo real do Kaggle fora da pasta (opcional)")
def test_nomes_ficticios_nao_coincidem_com_restaurantes_reais():
    restaurantes, _, _ = base()
    reais = {normalizar(nome) for nome in pd.read_csv(CATALOGO_REAL, usecols=["name"])["name"].dropna()}
    ficticios = restaurantes.loc[restaurantes["loja"].isna()]
    nomes = ficticios["rede"].fillna(ficticios["nome"])
    assert not {normalizar(nome) for nome in nomes} & reais


@precisa_da_base
def test_nomes_unicos_e_redes_mantem_culinaria():
    restaurantes, _, _ = base()
    assert restaurantes["nome"].is_unique
    assert (restaurantes.dropna(subset=["rede"]).groupby("rede")["culinaria"].nunique() == 1).all()


@precisa_da_base
def test_lojas_parceiras_e_notas():
    restaurantes, _, _ = base()
    parceiras = restaurantes.dropna(subset=["loja"])
    assert set(parceiras["loja"]) == set(LOJAS)
    assert set(parceiras["nome"]) == set(LOJAS.values())
    # Nota 0 da base original vira "sem avaliação"
    assert restaurantes["nota"].dropna().between(0, 5, inclusive="right").all()
    assert restaurantes["faixa_preco"].between(1, 5).all()
