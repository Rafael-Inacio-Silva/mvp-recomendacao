import { useEffect, useState } from 'react'
import { consultar } from '../api'

// POST /api/praca/recomendacoes para o cliente e o bairro escolhidos
export function useRecomendacoes(pronto, idCliente, bairro) {
  const [tentativa, setTentativa] = useState(0)
  const [resultado, setResultado] = useState({})
  const chave = JSON.stringify([idCliente, bairro, tentativa])

  useEffect(() => {
    if (!pronto) return
    const controle = new AbortController()
    consultar('praca/recomendacoes', {
      method: 'POST',
      dados: { id_cliente: idCliente, bairro },
      signal: controle.signal,
    })
      .then((dados) => {
        if (!controle.signal.aborted) setResultado({ chave, dados })
      })
      .catch((e) => {
        if (!controle.signal.aborted) setResultado({ chave, erro: e.message })
      })
    return () => controle.abort()
  }, [pronto, idCliente, bairro, chave])

  const estado = resultado.chave === chave ? resultado : { carregando: true }
  return [estado, () => setTentativa((t) => t + 1)]
}
