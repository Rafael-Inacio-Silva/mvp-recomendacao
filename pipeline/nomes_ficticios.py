"""Etapa 4 da base fictícia: nomes de restaurantes gerados por LLM uma vez e guardados em CSV."""

import json
import os
import re

import openai
import pandas as pd

from agente.llm import criar_cliente, criar_resposta
from pipeline.base_ficticia import BAIRROS, SEM_MARCA, normalizar

# Catálogo real do Kaggle (fora do git); usado só para que nenhum nome novo coincida com um restaurante real
CATALOGO_REAL = "dados/restaurante/restaurants.csv"
TAMANHO_LOTE = 60
TENTATIVAS_POR_CULINARIA = 30
# Letras (com acento), espaço, apóstrofo, hífen, ponto e &; sem números
NOME_VALIDO = re.compile(r"^[^\W\d_][\w '&.\-]{2,31}$")

INSTRUCOES = """Você cria nomes fictícios de restaurantes de delivery em São Paulo, para uma base de dados de demonstração.

Regras:
- todos os nomes combinam com a culinária pedida e soam como restaurantes reais de São Paulo;
- varie o estilo: nome de pessoa ou apelido, prato típico, lugar ou região, trocadilho leve, palavra estrangeira da culinária;
- não use marcas ou redes conhecidas, nem nomes de bairros;
- sem números e com no máximo 30 caracteres;
- não repita nenhum nome da lista de nomes já usados."""

FORMATO = {
    "type": "json_schema",
    "name": "nomes",
    "strict": True,
    "schema": {
        "type": "object",
        "properties": {"nomes": {"type": "array", "items": {"type": "string"}}},
        "required": ["nomes"],
        "additionalProperties": False,
    },
}


def nomes_proibidos(caminho_catalogo=CATALOGO_REAL):
    """Nomes de bairros e, quando o catálogo real está na pasta, nomes de restaurantes reais, já normalizados."""
    proibidos = {normalizar(bairro) for bairro in BAIRROS}
    if os.path.exists(caminho_catalogo):
        proibidos |= {normalizar(nome) for nome in pd.read_csv(caminho_catalogo, usecols=["name"])["name"].dropna()}
    else:
        print(f"Aviso: {caminho_catalogo} não encontrado; nomes novos não serão comparados com restaurantes reais")
    return proibidos


def quantidades_necessarias(restaurantes):
    """Quantos nomes cada culinária precisa: um por restaurante fora de rede e um por rede."""
    fora_de_rede = restaurantes[restaurantes["poi_brand_id"] == SEM_MARCA]["culinaria"].value_counts()
    redes = restaurantes[restaurantes["poi_brand_id"] != SEM_MARCA].drop_duplicates("poi_brand_id")["culinaria"].value_counts()
    return fora_de_rede.add(redes, fill_value=0).astype(int).sort_values(ascending=False)


def pedir_nomes(cliente, culinaria, quantidade, usados):
    entrada = (
        f"Culinária: {culinaria}\n"
        f"Quantidade de nomes: {quantidade}\n"
        f"Nomes já usados nesta culinária: {'; '.join(usados[-300:]) or 'nenhum'}"
    )
    resposta = criar_resposta(cliente, INSTRUCOES, entrada, esforco="low", formato=FORMATO)
    return json.loads(resposta.output_text)["nomes"]


def gerar_nomes(necessarios, caminho, proibidos, cliente=None):
    """Completa o CSV de nomes até cada culinária ter o necessário; o LLM só é chamado para o que falta."""
    print("\n=== Etapa 4: nomes fictícios ===\n")
    salvos = pd.read_csv(caminho) if os.path.exists(caminho) else pd.DataFrame(columns=["culinaria", "nome"])
    vistos = {normalizar(nome) for nome in salvos["nome"]}

    faltando = {c: n - (salvos["culinaria"] == c).sum() for c, n in necessarios.items()}
    faltando = {c: n for c, n in faltando.items() if n > 0}
    if not faltando:
        print(f"Nomes já salvos em {caminho}: {len(salvos)}")
        return salvos

    cliente = cliente or criar_cliente(tempo_limite=120)
    if cliente is None:
        raise SystemExit("OPENAI_API_KEY não encontrada no .env; os nomes fictícios precisam do LLM na primeira execução.")

    for culinaria, falta in faltando.items():
        usados = salvos.loc[salvos["culinaria"] == culinaria, "nome"].tolist()
        novos = []
        for _ in range(TENTATIVAS_POR_CULINARIA):
            if len(novos) >= falta:
                break
            try:
                sugeridos = pedir_nomes(cliente, culinaria, min(TAMANHO_LOTE, falta - len(novos) + 10), usados + novos)
            except (openai.OpenAIError, json.JSONDecodeError, KeyError) as erro:
                print(f"Aviso: falha na chamada ao LLM ({type(erro).__name__}); nova tentativa")
                continue
            for nome in sugeridos:
                nome = " ".join(nome.split())
                chave = normalizar(nome)
                # Descarta nome inválido, repetido ou igual a um restaurante real
                if NOME_VALIDO.match(nome) and chave and chave not in vistos and chave not in proibidos:
                    vistos.add(chave)
                    novos.append(nome)
        if len(novos) < falta:
            raise SystemExit(f"Não foi possível gerar nomes suficientes para {culinaria} ({len(novos)} de {falta})")
        salvos = pd.concat([salvos, pd.DataFrame({"culinaria": culinaria, "nome": novos[:falta]})], ignore_index=True)
        salvos.to_csv(caminho, index=False)
        print(f"{culinaria}: {falta} nomes")

    print(f"Nomes salvos em {caminho}: {len(salvos)}")
    return salvos


def distribuir_nomes(restaurantes, salvos, gerador):
    """Nome de cada restaurante fora de rede e de cada rede, sorteados entre os nomes da culinária."""
    lojas, redes = {}, {}
    for culinaria, grupo in restaurantes.groupby("culinaria"):
        fora_de_rede = sorted(grupo.loc[grupo["poi_brand_id"] == SEM_MARCA, "wm_poi_id"])
        marcas = sorted(grupo.loc[grupo["poi_brand_id"] != SEM_MARCA, "poi_brand_id"].unique())
        entidades = [("loja", i) for i in fora_de_rede] + [("rede", m) for m in marcas]
        nomes = salvos.loc[salvos["culinaria"] == culinaria, "nome"].tolist()
        for posicao, (tipo, identificador) in zip(gerador.permutation(len(entidades)), entidades):
            (lojas if tipo == "loja" else redes)[identificador] = nomes[posicao]
    return {"lojas": lojas, "redes": redes}
