"""Base fictícia de pedidos de São Paulo: o comportamento vem da base da Meituan, e os rótulos são fictícios."""

import unicodedata
from datetime import date

import numpy as np
import pandas as pd

from lojas import LOJAS

PASTA_ORIGINAL = "dados/meituan"
PASTA_FICTICIA = "dados/garfo_certo"
# Restaurantes por culinária em São Paulo, contados no catálogo real do Kaggle (fev/2021)
ARQUIVO_CULINARIAS_SP = f"{PASTA_FICTICIA}/culinarias_sao_paulo.csv"
SEMENTE = 2026

# Áreas da base original, da que tem mais pedidos para a que tem menos -> bairros de São Paulo
BAIRROS = [
    "Pinheiros", "Vila Mariana", "Moema", "Tatuapé", "Santana", "Mooca",
    "Itaim Bibi", "Lapa", "Liberdade", "Butantã", "Bela Vista",
]

# As 4 semanas originais (segunda a domingo) passam para 4 semanas recentes, com os mesmos dias da semana
PRIMEIRO_DIA_ORIGINAL = date(2021, 3, 1)
PRIMEIRO_DIA_FICTICIO = date(2026, 10, 26)
FUSO_ORIGINAL = "Asia/Shanghai"
# Aproxima o almoço do meio-dia e o jantar das 19h
HORAS_A_SOMAR = 1

# Faixa de valor do pedido (yuan na original) -> mesma faixa em reais e posição usada na faixa de preço
FAIXAS_DE_VALOR = {
    "<29": ("até R$ 29", 1),
    "[29,36)": ("R$ 29 a 36", 2),
    "[36,49)": ("R$ 36 a 49", 3),
    "[49,65)": ("R$ 49 a 65", 4),
    ">=65": ("acima de R$ 65", 5),
}

# Culinárias do catálogo de São Paulo que não são restaurantes, ou que são raras demais para esta base
CULINARIAS_FORA = {"Mercado", "Conveniência", "Congelados", "Congelados Fit", "Presentes"}
PARTICIPACAO_MINIMA = 0.001

# Culinária de cada loja parceira, que aparece na base com o nome e o link da loja
CULINARIAS_DAS_LOJAS = {"mexicano": "Mexicana", "indiano": "Indiana"}

SEM_MARCA = 8
CATEGORIA_DESCONHECIDA = "未知"

NOMES_DE_CLIENTES = [
    "Ana", "Beatriz", "Bruna", "Camila", "Carla", "Clara", "Daniela", "Débora", "Eduarda", "Fernanda",
    "Gabriela", "Helena", "Isabela", "Joana", "Júlia", "Larissa", "Laura", "Letícia", "Luana", "Luíza",
    "Mariana", "Marina", "Natália", "Patrícia", "Paula", "Rafaela", "Renata", "Sofia", "Tatiane", "Vanessa",
    "André", "Bruno", "Caio", "Carlos", "Daniel", "Diego", "Eduardo", "Felipe", "Gabriel", "Gustavo",
    "Henrique", "Igor", "João", "José", "Leonardo", "Lucas", "Marcelo", "Mateus", "Murilo", "Nicolas",
    "Otávio", "Paulo", "Pedro", "Rafael", "Renato", "Ricardo", "Rodrigo", "Thiago", "Vinícius", "Vítor",
]
INICIAIS = "ABCDEFGHIJLMNOPRSTV"


def normalizar(texto):
    """Minúsculas, sem acentos e só com letras e números, para comparar nomes."""
    texto = unicodedata.normalize("NFKD", str(texto)).encode("ascii", "ignore").decode()
    return "".join(caractere for caractere in texto.lower() if caractere.isalnum())


# ---------------------------------------------------------------- etapa 1: carregamento


def carregar_pedidos(pasta=PASTA_ORIGINAL):
    """Pedidos das semanas de treino e de teste, cada um com o cliente, o restaurante, a área e o horário."""
    colunas = ["user_id", "wm_order_id", "wm_poi_id", "aor_id", "order_timestamp", "order_price_interval"]
    treino = pd.read_csv(f"{pasta}/orders_train.txt", sep="\t", usecols=colunas)
    treino["conjunto"] = "treino"

    # Na semana de teste, o restaurante fica num arquivo separado, ligado pelo número do pedido
    teste = pd.read_csv(f"{pasta}/orders_test_poi.txt", sep="\t", usecols=[c for c in colunas if c not in ("wm_poi_id", "order_price_interval")])
    rotulos = pd.read_csv(f"{pasta}/orders_poi_test_label.txt", sep="\t", usecols=["wm_order_id", "wm_poi_id"])
    teste = teste.merge(rotulos, on="wm_order_id", how="inner")
    teste["conjunto"] = "teste"

    return pd.concat([treino, teste], ignore_index=True)


def carregar_restaurantes(pedidos, pasta=PASTA_ORIGINAL):
    """Restaurantes que receberam pelo menos um pedido."""
    restaurantes = pd.read_csv(f"{pasta}/pois.txt", sep="\t")
    return restaurantes[restaurantes["wm_poi_id"].isin(pedidos["wm_poi_id"])].reset_index(drop=True)


def mostrar_visao_geral(pedidos, restaurantes):
    print("=== Etapa 1: carregamento da base original ===\n")
    por_cliente = pedidos.groupby("user_id").size()
    print(f"Pedidos: {len(pedidos)} (treino {(pedidos['conjunto'] == 'treino').sum()}, teste {(pedidos['conjunto'] == 'teste').sum()})")
    print(f"Clientes: {pedidos['user_id'].nunique()} ({(por_cliente >= 3).sum()} com 3 pedidos ou mais)")
    print(f"Restaurantes com pedidos: {len(restaurantes)}")
    print(f"Áreas: {pedidos['aor_id'].nunique()}")
    print(f"Pedidos duplicados: {pedidos['wm_order_id'].duplicated().sum()}")


# ---------------------------------------------------------------- etapa 2: bairros, datas e valores


def mapear_bairros(pedidos):
    """Área original -> bairro, na ordem do volume de pedidos."""
    areas = pedidos["aor_id"].value_counts().index
    return {int(area): bairro for area, bairro in zip(areas, BAIRROS)}


def converter_datas(timestamps):
    """Horário local da base original, levado para as semanas fictícias com os mesmos dias da semana."""
    local = pd.to_datetime(timestamps, unit="s", utc=True).dt.tz_convert(FUSO_ORIGINAL).dt.tz_localize(None)
    deslocamento = pd.Timedelta(days=(PRIMEIRO_DIA_FICTICIO - PRIMEIRO_DIA_ORIGINAL).days, hours=HORAS_A_SOMAR)
    return local + deslocamento


def faixa_de_preco(pedidos):
    """Faixa de preço de cada restaurante (1 a 5): a mediana das faixas de valor dos pedidos dele."""
    posicao = pedidos["order_price_interval"].map({faixa: valor[1] for faixa, valor in FAIXAS_DE_VALOR.items()})
    faixas = posicao.groupby(pedidos["wm_poi_id"]).median().round()
    return faixas.fillna(faixas.median()).astype(int)


# ---------------------------------------------------------------- etapa 3: culinárias


def proporcoes_de_sao_paulo(caminho=ARQUIVO_CULINARIAS_SP):
    """Participação de cada culinária entre os restaurantes de São Paulo do catálogo real."""
    contagem = pd.read_csv(caminho).set_index("culinaria")["restaurantes"]
    contagem = contagem[~contagem.index.isin(CULINARIAS_FORA)]
    proporcoes = contagem / contagem.sum()
    mantidas = (proporcoes >= PARTICIPACAO_MINIMA) | proporcoes.index.isin(CULINARIAS_DAS_LOJAS.values())
    proporcoes = proporcoes[mantidas]
    return proporcoes / proporcoes.sum()


def atribuir_culinarias(restaurantes, proporcoes, gerador, pedidos_por_restaurante=None):
    """Culinária de cada restaurante, seguindo a proporção de São Paulo.

    Restaurantes da mesma categoria original recebem a mesma culinária, para manter os grupos de gosto da base.
    Cada categoria, da maior para a menor, vai para a culinária que está mais longe da sua meta.
    """
    meta = proporcoes * len(restaurantes)
    atribuidos = pd.Series(0.0, index=meta.index)
    culinarias = pd.Series(index=restaurantes.index, dtype=object)

    categorias = restaurantes["primary_third_tag_name"].astype(str)
    conhecidas = categorias[categorias != CATEGORIA_DESCONHECIDA]
    tamanhos = conhecidas.value_counts()
    for categoria in sorted(tamanhos.index, key=lambda c: (-tamanhos[c], c)):
        escolhida = (meta - atribuidos).idxmax()
        culinarias[conhecidas.index[conhecidas == categoria]] = escolhida
        atribuidos[escolhida] += tamanhos[categoria]

    # Sem categoria conhecida: um por um, em ordem sorteada, para a culinária mais longe da meta
    for posicao in gerador.permutation(categorias.index[categorias == CATEGORIA_DESCONHECIDA]):
        escolhida = (meta - atribuidos).idxmax()
        culinarias[posicao] = escolhida
        atribuidos[escolhida] += 1

    # Lojas da mesma rede ficam com a culinária mais comum da rede
    em_rede = restaurantes["poi_brand_id"] != SEM_MARCA
    da_rede = culinarias[em_rede].groupby(restaurantes.loc[em_rede, "poi_brand_id"]).agg(lambda c: c.value_counts().index[0])
    culinarias[em_rede] = restaurantes.loc[em_rede, "poi_brand_id"].map(da_rede)

    # Cada loja parceira precisa de um restaurante fora de rede na sua culinária: o de mais pedidos,
    # entre os sem categoria da culinária mais acima da meta, para que a loja apareça na recomendação
    pedidos = restaurantes["wm_poi_id"].map(pedidos_por_restaurante).fillna(0) if pedidos_por_restaurante is not None else pd.Series(0, index=restaurantes.index)
    for culinaria in CULINARIAS_DAS_LOJAS.values():
        if culinaria not in meta.index or (culinarias[~em_rede] == culinaria).any():
            continue
        sobra = culinarias.value_counts() - meta
        candidatos = categorias.index[(categorias == CATEGORIA_DESCONHECIDA) & ~em_rede & (culinarias == sobra.idxmax())]
        culinarias[pedidos[candidatos].idxmax()] = culinaria
    return culinarias


def mostrar_culinarias(culinarias, proporcoes):
    print("\n=== Etapa 3: culinárias ===\n")
    comparacao = pd.DataFrame({
        "base_ficticia_%": (culinarias.value_counts(normalize=True) * 100).round(1),
        "sao_paulo_%": (proporcoes * 100).round(1),
    }).fillna(0).sort_values("sao_paulo_%", ascending=False)
    print(comparacao.head(15).to_string())
    print(f"Culinárias na base: {culinarias.nunique()}")


# ---------------------------------------------------------------- etapa 5: montagem da base


def escolher_lojas_parceiras(restaurantes, pedidos_por_restaurante):
    """Para cada loja do MVP, o restaurante fora de rede com mais pedidos na culinária dela."""
    parceiros = {}
    for loja, culinaria in CULINARIAS_DAS_LOJAS.items():
        candidatos = restaurantes[(restaurantes["culinaria"] == culinaria) & (restaurantes["poi_brand_id"] == SEM_MARCA)]
        if candidatos.empty:
            raise ValueError(f"Nenhum restaurante fora de rede com culinária {culinaria}")
        escolhido = candidatos["wm_poi_id"].map(pedidos_por_restaurante).idxmax()
        parceiros[escolhido] = loja
    return parceiros


def avaliar_lojas_parceiras(tabela, pedidos_por_restaurante):
    """Loja parceira sem avaliação troca de identidade com um restaurante avaliado.

    Entram os restaurantes fora de rede, com nota e sem loja; vence o de volume de pedidos mais
    próximo ao da loja parceira já avaliada com mais pedidos (empate: o menor identificador).
    Nome, culinária e loja são rótulos fictícios; nota, bairro e pedidos continuam com o restaurante.
    """
    tabela = tabela.copy()
    pedidos = tabela["id_restaurante"].map(pedidos_por_restaurante).fillna(0)
    avaliadas = tabela["loja"].notna() & tabela["nota"].notna()
    if not avaliadas.any():
        return tabela
    referencia = pedidos[avaliadas].max()
    for origem in tabela.index[tabela["loja"].notna() & tabela["nota"].isna()]:
        candidatos = tabela.index[tabela["loja"].isna() & tabela["rede"].isna() & tabela["nota"].notna()]
        if candidatos.empty:
            continue
        destino = min(candidatos, key=lambda i: (abs(pedidos[i] - referencia), tabela.at[i, "id_restaurante"]))
        for coluna in ("nome", "culinaria", "loja"):
            tabela.at[origem, coluna], tabela.at[destino, coluna] = tabela.at[destino, coluna], tabela.at[origem, coluna]
    return tabela


def nomes_de_clientes(quantidade, gerador):
    """Nome e inicial do sobrenome, como aparecem num app de delivery."""
    nomes = gerador.choice(NOMES_DE_CLIENTES, size=quantidade)
    iniciais = gerador.choice(list(INICIAIS), size=quantidade)
    return [f"{nome} {inicial}." for nome, inicial in zip(nomes, iniciais)]


def montar_base(pedidos, restaurantes, nomes, bairros, gerador):
    """Tabelas da base fictícia: restaurantes, clientes e pedidos, com identificadores novos."""
    restaurantes = restaurantes.sort_values("wm_poi_id").reset_index(drop=True)
    novo_restaurante = dict(zip(restaurantes["wm_poi_id"], range(1, len(restaurantes) + 1)))

    # Bairro do restaurante: o da área dele; sem área, o mais comum entre os seus pedidos
    area_dos_pedidos = pedidos.groupby("wm_poi_id")["aor_id"].agg(lambda a: a.value_counts().index[0])
    area = restaurantes["aor_id"].fillna(restaurantes["wm_poi_id"].map(area_dos_pedidos)).astype(int)
    bairro_do_restaurante = area.map(bairros)

    # Lojas de rede: nome da rede e bairro; com mais de uma unidade no bairro, também o número dela
    rede = restaurantes["poi_brand_id"].map(nomes["redes"]).where(restaurantes["poi_brand_id"] != SEM_MARCA)
    unidade = rede + " – " + bairro_do_restaurante
    numero = unidade.dropna().groupby(unidade.dropna()).cumcount() + 1
    repetida = unidade.map(unidade.value_counts()) > 1
    unidade = unidade.where(~repetida, unidade + " " + numero.reindex(unidade.index).astype("Int64").astype(str))
    nome = restaurantes["wm_poi_id"].map(nomes["lojas"]).fillna(unidade)

    pedidos_por_restaurante = pedidos["wm_poi_id"].value_counts()
    parceiros = escolher_lojas_parceiras(restaurantes, pedidos_por_restaurante)
    loja = pd.Series(parceiros).reindex(restaurantes.index)
    nome = nome.where(loja.isna(), loja.map(LOJAS))

    tabela_restaurantes = pd.DataFrame({
        "id_restaurante": restaurantes["wm_poi_id"].map(novo_restaurante),
        "nome": nome,
        "rede": rede,
        "culinaria": restaurantes["culinaria"],
        "bairro": bairro_do_restaurante,
        # Nota 0 significa "sem avaliação"
        "nota": restaurantes["poi_score"].where(restaurantes["poi_score"] > 0).round(2),
        "faixa_preco": restaurantes["wm_poi_id"].map(faixa_de_preco(pedidos)).fillna(2).astype(int),
        "loja": loja,
    })

    tabela_restaurantes = avaliar_lojas_parceiras(
        tabela_restaurantes, pedidos_por_restaurante.rename(index=novo_restaurante)
    )

    # Clientes em ordem sorteada, para que o número não revele a ordem da base original
    clientes = gerador.permutation(pedidos["user_id"].unique())
    novo_cliente = dict(zip(clientes, range(1, len(clientes) + 1)))
    pedidos = pedidos.assign(
        id_cliente=pedidos["user_id"].map(novo_cliente),
        bairro=pedidos["aor_id"].map(bairros),
        data_hora=converter_datas(pedidos["order_timestamp"]),
    )
    bairro_do_cliente = pedidos.groupby("id_cliente")["bairro"].agg(lambda b: b.value_counts().index[0])
    tabela_clientes = pd.DataFrame({"id_cliente": range(1, len(clientes) + 1)})
    tabela_clientes["nome"] = nomes_de_clientes(len(tabela_clientes), gerador)
    tabela_clientes["bairro"] = tabela_clientes["id_cliente"].map(bairro_do_cliente)

    pedidos = pedidos.sort_values(["data_hora", "wm_order_id"]).reset_index(drop=True)
    tabela_pedidos = pd.DataFrame({
        "id_pedido": range(1, len(pedidos) + 1),
        "id_cliente": pedidos["id_cliente"],
        "id_restaurante": pedidos["wm_poi_id"].map(novo_restaurante),
        "data_hora": pedidos["data_hora"].dt.strftime("%Y-%m-%d %H:%M:%S"),
        "bairro": pedidos["bairro"],
        "faixa_valor": pedidos["order_price_interval"].map({faixa: valor[0] for faixa, valor in FAIXAS_DE_VALOR.items()}),
        "conjunto": pedidos["conjunto"],
    })
    return tabela_restaurantes, tabela_clientes, tabela_pedidos


def mostrar_base(restaurantes, clientes, pedidos):
    print("\n=== Etapa 5: base fictícia ===\n")
    print(f"Restaurantes: {len(restaurantes)} ({restaurantes['rede'].notna().sum()} de rede, {restaurantes['nota'].isna().sum()} sem avaliação)")
    print(f"Clientes: {len(clientes)}")
    print(f"Pedidos: {len(pedidos)}, de {pedidos['data_hora'].min()} a {pedidos['data_hora'].max()}")
    print(f"Nomes repetidos: {restaurantes['nome'].duplicated().sum()}")
    print("\nLojas parceiras:")
    print(restaurantes[restaurantes["loja"].notna()][["nome", "culinaria", "bairro", "nota"]].to_string(index=False))
    print("\nAmostra:")
    print(restaurantes.sample(8, random_state=SEMENTE)[["nome", "culinaria", "bairro", "nota", "faixa_preco"]].to_string(index=False))


def gerador_aleatorio():
    return np.random.default_rng(SEMENTE)
