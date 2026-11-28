"""Validação da consulta da praça antes da recomendação (RN-P07)."""

CAMPOS = ("id_cliente", "bairro")


def validar_consulta(corpo, bairros):
    """Valida e normaliza `id_cliente` e `bairro`.

    Retorna {"ok": True, "value": {...}} ou {"ok": False, "errors": [{"field": ..., "code": ...}]}.
    Não lança exceção e não confere se o cliente existe (isso é feito no serviço, com o status 404).
    """
    erros = []
    valor = {}

    for campo in sorted(set(corpo) - set(CAMPOS), key=str):
        erros.append({"field": str(campo), "code": "unknown_field"})

    # id_cliente: inteiro positivo, ou ausente/nulo para o visitante sem histórico
    id_cliente = corpo.get("id_cliente")
    if id_cliente is None:
        valor["id_cliente"] = None
    elif isinstance(id_cliente, bool) or not isinstance(id_cliente, int):
        erros.append({"field": "id_cliente", "code": "invalid_type"})
    elif id_cliente < 1:
        erros.append({"field": "id_cliente", "code": "out_of_range"})
    else:
        valor["id_cliente"] = id_cliente

    # bairro: um dos bairros atendidos, sem diferença de maiúsculas; obrigatório para o visitante
    bairro = corpo.get("bairro")
    oficiais = {nome.lower(): nome for nome in bairros}
    if bairro is None:
        if id_cliente is None:
            erros.append({"field": "bairro", "code": "null"})
        valor["bairro"] = None
    elif not isinstance(bairro, str):
        erros.append({"field": "bairro", "code": "invalid_type"})
    elif not bairro.strip():
        erros.append({"field": "bairro", "code": "empty"})
    elif bairro.strip().lower() not in oficiais:
        erros.append({"field": "bairro", "code": "unknown_bairro"})
    else:
        valor["bairro"] = oficiais[bairro.strip().lower()]

    if erros:
        return {"ok": False, "errors": erros}
    return {"ok": True, "value": valor}
