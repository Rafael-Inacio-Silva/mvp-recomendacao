"""Testes da praça virtual: grupos, pontuação, nota ponderada, validação e os dois percursos pela API."""

import os

import numpy as np
import pandas as pd
import pytest
from fastapi.testclient import TestClient

import api
from modelo.praca import METODOS, montar_card, montar_indice, nota_ponderada, recomendar, vizinho_parecido
from modelo.validacao_praca import validar_consulta
from pipeline.base_ficticia import BAIRROS, PASTA_FICTICIA, avaliar_lojas_parceiras

precisa_da_base = pytest.mark.skipif(
    not os.path.exists(f"{PASTA_FICTICIA}/pedidos.csv.gz"),
    reason="execute preparar_base_ficticia.py antes",
)


def base_pequena():
    """6 restaurantes e 8 clientes; o restaurante 5 é outra unidade da rede do restaurante 4."""
    restaurantes = pd.DataFrame({
        "id_restaurante": [1, 2, 3, 4, 5, 6],
        "nome": ["Alfa", "Beta", "Gama", "Delta – Lapa", "Delta – Moema", "Épsilon"],
        "rede": [None, None, None, "Delta", "Delta", None],
        "culinaria": ["Pizza", "Pizza", "Japonesa", "Lanches", "Lanches", "Açaí"],
        "bairro": ["Lapa", "Lapa", "Moema", "Lapa", "Moema", "Moema"],
        "nota": [4.8, 5.0, np.nan, 4.5, 4.5, 4.2],
        "loja": [None, None, None, None, None, "mexicano"],
    })
    linhas = []
    pedido = 0
    # Cliente 1 pediu 3 vezes no 1 e 1 vez no 4; o pedido 2 aparece em duas linhas e conta uma vez só
    for restaurante in [1, 1, 1, 4]:
        pedido += 1
        linhas.append((pedido, 1, restaurante, "Lapa"))
    linhas.append((2, 1, 1, "Lapa"))
    # Clientes 2 a 7 pedem no 1 e no 3 (quem pede no Alfa também pede no Gama) e no 5
    for cliente in range(2, 8):
        for restaurante in [1, 3, 5]:
            pedido += 1
            linhas.append((pedido, cliente, restaurante, "Moema"))
    # Cliente 8 pediu só no 2, em Lapa
    pedido += 1
    linhas.append((pedido, 8, 2, "Lapa"))
    pedidos = pd.DataFrame(linhas, columns=["id_pedido", "id_cliente", "id_restaurante", "bairro"])
    return montar_indice(pedidos, restaurantes)


def test_nota_ponderada_segura_nota_alta_com_poucos_pedidos():
    notas = np.array([5.0, 4.8, np.nan])
    ponderadas = nota_ponderada(notas, np.array([1, 1000, 50]), media=4.64, confianca=132, nota_sem_avaliacao=4.53)
    assert ponderadas[0] < ponderadas[1]
    assert ponderadas[0] == pytest.approx((5.0 + 132 * 4.64) / 133)
    assert ponderadas[2] == 4.53


def test_peca_de_novo_conta_pedidos_distintos():
    indice = base_pequena()
    grupos = recomendar(indice, 1, "Lapa")
    cards = [montar_card(indice, card, posicao, "Lapa") for posicao, card in enumerate(grupos["peca_de_novo"], 1)]
    assert [card["nome"] for card in cards] == ["Alfa", "Delta – Lapa"]
    assert cards[0]["motivo"] == "Você já fez 3 pedidos aqui"
    assert cards[1]["motivo"] == "Você já fez 1 pedido aqui"
    assert cards[0]["pontos_sinal"] == 60.0


@pytest.mark.parametrize("metodo", METODOS)
def test_voce_pode_gostar_so_tem_restaurantes_novos(metodo):
    indice = base_pequena()
    cards = recomendar(indice, 1, "Lapa", metodo)["voce_pode_gostar"]
    nomes = [indice["restaurantes"].at[card["posicao_indice"], "nome"] for card in cards]
    # Gama é novo e tem 6 clientes; Delta – Moema é outra unidade de uma rede já visitada
    assert nomes == ["Gama"]
    assert cards[0]["metodo"] == metodo
    card = montar_card(indice, cards[0], 1, "Lapa")
    if metodo == "item-item":
        assert card["motivo"] == "Quem pede em Alfa também pede aqui"
    else:
        assert card["motivo"].endswith("clientes com pedidos parecidos com os seus pedem aqui")


def test_restaurante_com_poucos_clientes_nao_entra_em_voce_pode_gostar():
    indice = base_pequena()
    # O Beta só tem 1 cliente (o 8), abaixo do mínimo de 5
    cards = recomendar(indice, 2, "Moema")["voce_pode_gostar"]
    assert 1 not in {card["posicao_indice"] for card in cards}


def test_populares_contam_os_pedidos_do_bairro_e_atendem_o_visitante():
    indice = base_pequena()
    grupos = recomendar(indice, None, "Lapa")
    assert grupos["peca_de_novo"] == [] and grupos["voce_pode_gostar"] == []
    cards = [montar_card(indice, card, posicao, "Lapa") for posicao, card in enumerate(grupos["populares_na_regiao"], 1)]
    # Em Lapa: Alfa 3 pedidos distintos, Delta – Lapa 1 e Beta 1
    assert cards[0]["nome"] == "Alfa" and cards[0]["motivo"] == "3 pedidos feitos em Lapa"
    assert len(cards) == 2


def test_restaurante_aparece_em_um_grupo_so_e_pontos_somam():
    indice = base_pequena()
    grupos = recomendar(indice, 1, "Moema")
    vistos = [card["posicao_indice"] for cards in grupos.values() for card in cards]
    assert len(vistos) == len(set(vistos))
    for cards in grupos.values():
        for card in cards:
            assert card["pontos_sinal"] <= 60 and card["pontos_avaliacao"] <= 40
            assert card["pontuacao"] == pytest.approx(card["pontos_sinal"] + card["pontos_avaliacao"])


def test_card_separa_nota_dos_clientes_e_valor_de_referencia():
    indice = base_pequena()
    card = next(c for c in recomendar(indice, 2, "Moema")["peca_de_novo"] if c["posicao_indice"] == 2)
    exibido = montar_card(indice, card, 1, "Moema")
    assert exibido["nota_media"] is None and exibido["avaliado"] is False
    assert exibido["nota_ponderada"] == indice["parametros"]["nota_sem_avaliacao"]
    assert exibido["quantidade_avaliacoes"] is None


def test_validacao_da_consulta():
    assert validar_consulta({"id_cliente": 7, "bairro": "lapa"}, BAIRROS) == {"ok": True, "value": {"id_cliente": 7, "bairro": "Lapa"}}
    assert validar_consulta({"bairro": "Moema"}, BAIRROS)["value"] == {"id_cliente": None, "bairro": "Moema"}
    erros = validar_consulta({"id_cliente": True, "bairro": "Centro", "extra": 1}, BAIRROS)["errors"]
    assert erros == [
        {"field": "extra", "code": "unknown_field"},
        {"field": "id_cliente", "code": "invalid_type"},
        {"field": "bairro", "code": "unknown_bairro"},
    ]
    assert validar_consulta({}, BAIRROS)["errors"] == [{"field": "bairro", "code": "null"}]
    assert validar_consulta({"id_cliente": 0, "bairro": " "}, BAIRROS)["errors"] == [
        {"field": "id_cliente", "code": "out_of_range"},
        {"field": "bairro", "code": "empty"},
    ]


# ---------------------------------------------------------------- percursos completos pela API


@pytest.fixture
def cliente_http():
    return TestClient(api.app)


def conferir_pontos(grupos):
    for grupo in grupos:
        assert [card["posicao"] for card in grupo["restaurantes"]] == list(range(1, len(grupo["restaurantes"]) + 1))
        for card in grupo["restaurantes"]:
            assert card["pontuacao"] == pytest.approx(card["pontos_sinal"] + card["pontos_avaliacao"])
            assert 0 <= card["pontos_sinal"] <= 60 and 0 <= card["pontos_avaliacao"] <= 40


@precisa_da_base
def test_percurso_cliente_com_historico(cliente_http):
    fiel = next(c for c in cliente_http.get("/api/praca/clientes-exemplo").json() if c["perfil"] == "explorador")
    historico = cliente_http.get(f"/api/praca/clientes/{fiel['id_cliente']}").json()["historico"]
    pedidos_por_restaurante = {r["id_restaurante"]: r["pedidos"] for r in historico}

    resposta = cliente_http.post("/api/praca/recomendacoes", json={"id_cliente": fiel["id_cliente"], "bairro": fiel["bairro"]})
    assert resposta.status_code == 200
    grupos = {grupo["grupo"]: grupo["restaurantes"] for grupo in resposta.json()["grupos"]}
    assert list(grupos) == ["peca_de_novo", "voce_pode_gostar", "populares_na_regiao"]

    assert 0 < len(grupos["peca_de_novo"]) <= 4
    for card in grupos["peca_de_novo"]:
        quantos = pedidos_por_restaurante[card["id_restaurante"]]
        assert card["motivo"] == (f"Você já fez {quantos} pedidos aqui" if quantos > 1 else "Você já fez 1 pedido aqui")
    assert 0 < len(grupos["voce_pode_gostar"]) <= 4
    assert not {card["id_restaurante"] for card in grupos["voce_pode_gostar"]} & set(pedidos_por_restaurante)
    assert all(card["metodo"] in METODOS for card in grupos["voce_pode_gostar"])
    assert len(grupos["populares_na_regiao"]) <= 2
    conferir_pontos(resposta.json()["grupos"])


@precisa_da_base
def test_percurso_visitante_sem_historico(cliente_http):
    resposta = cliente_http.post("/api/praca/recomendacoes", json={"id_cliente": None, "bairro": "Moema"})
    corpo = resposta.json()
    assert resposta.status_code == 200 and corpo["cliente"] is None
    assert [grupo["grupo"] for grupo in corpo["grupos"]] == ["populares_na_regiao"]
    populares = corpo["grupos"][0]["restaurantes"]
    assert 0 < len(populares) <= 2 and all("em Moema" in card["motivo"] for card in populares)
    conferir_pontos(corpo["grupos"])


@precisa_da_base
def test_lojas_da_praca_e_erros(cliente_http):
    lojas = cliente_http.get("/api/praca/lojas").json()
    assert {loja["loja"] for loja in lojas} == {"mexicano", "indiano"}
    assert all(loja["cardapio"] == f"/api/lojas/{loja['loja']}/cardapio" for loja in lojas)
    # Sem avaliação, a nota média vem nula e a ponderada usa a nota de referência
    assert all(loja["nota_media"] is None or 0 < loja["nota_media"] <= 5 for loja in lojas)
    assert all(0 < loja["nota_ponderada"] <= 5 for loja in lojas)
    assert len(cliente_http.get("/api/praca/bairros").json()) == 11

    assert cliente_http.post("/api/praca/recomendacoes", json={"id_cliente": 999999999}).status_code == 404
    resposta = cliente_http.post("/api/praca/recomendacoes", json={"bairro": "Centro"})
    assert resposta.status_code == 400 and resposta.json()["errors"][0]["code"] == "unknown_bairro"
    assert cliente_http.get("/api/praca/clientes/abc").status_code == 400


def test_vizinho_parecido_mostra_o_que_o_cliente_ainda_nao_pediu():
    indice = base_pequena()
    achado = vizinho_parecido(indice, 1)
    # O cliente 1 pediu no Alfa; o vizinho também, e pede no Gama e no Delta – Moema
    assert achado["id_cliente"] == 2
    assert achado["em_comum"] == [0]
    assert sorted(posicao for posicao, _ in achado["novidades"]) == [2, 4]
    assert vizinho_parecido(indice, None) is None
    # Quem só pediu num restaurante que ninguém mais usa não tem vizinho
    assert vizinho_parecido(indice, 8) is None


def test_loja_sem_avaliacao_troca_de_identidade_com_um_restaurante_avaliado():
    tabela = pd.DataFrame({
        "id_restaurante": [1, 2, 3, 4],
        "nome": ["Loja A", "Loja B", "Perto", "Longe"],
        "rede": [None, None, None, None],
        "culinaria": ["Mexicana", "Indiana", "Salgados", "Pizza"],
        "bairro": ["Lapa", "Moema", "Lapa", "Moema"],
        "nota": [4.8, np.nan, 4.5, 4.9],
        "loja": ["mexicano", "indiano", None, None],
    })
    nova = avaliar_lojas_parceiras(tabela, pd.Series({1: 180, 2: 11, 3: 175, 4: 900}))
    assert nova.loc[2, ["nome", "culinaria", "loja", "nota"]].tolist() == ["Loja B", "Indiana", "indiano", 4.5]
    assert nova.loc[1, ["nome", "culinaria"]].tolist() == ["Perto", "Salgados"]
    assert pd.isna(nova.loc[1, "loja"])
