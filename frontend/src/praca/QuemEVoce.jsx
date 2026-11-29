import React, { useEffect, useState } from 'react'
import { consultar } from '../api'
import { Aviso, Marca } from '../ui'
import { nomeDe } from './avatares'
import Retrato from './Retrato'

// Restaurantes em que a pessoa mais pede, vindos do histórico da base
function useHistorico(idCliente) {
  const [lista, setLista] = useState(null)
  useEffect(() => {
    if (!idCliente) return
    const controle = new AbortController()
    consultar('praca/clientes/' + idCliente, { signal: controle.signal })
      .then((r) => setLista(r.historico))
      .catch(() => {})
    return () => controle.abort()
  }, [idCliente])
  return lista
}

function Pessoa({ pessoa, ultima, escolher }) {
  const historico = useHistorico(pessoa.id_cliente)
  return (
    <li>
      <button onClick={() => escolher(pessoa)} aria-current={ultima ? 'true' : undefined}>
        <Retrato pessoa={pessoa} />
        <strong>{nomeDe(pessoa)}</strong>
        <span>{pessoa.descricao}</span>
        {pessoa.id_cliente ? (
          <small>
            {pessoa.pedidos} pedidos · {pessoa.bairro}
            {historico && (
              <>
                <br />
                Mais pede em {historico[0].nome}
              </>
            )}
          </small>
        ) : (
          <small>Vê os mais pedidos do bairro</small>
        )}
      </button>
    </li>
  )
}

// Primeira tela, com a praça girando ao fundo
export default function QuemEVoce({ pessoas, estado, repetir, ultimo, escolher }) {
  return (
    <div className="quemEVoce">
      <div>
        <span className="palavra">
          <Marca plataforma />
          Garfo Certo
        </span>
        <h1>Quem é você?</h1>
        <p>Escolha uma pessoa para entrar na praça. Cada uma tem o próprio histórico e pedido.</p>
        {estado.erro && <Aviso texto={estado.erro} repetir={repetir} />}
        {estado.carregando && <p role="status">Buscando as pessoas…</p>}
        <ul>
          {pessoas.map((pessoa) => (
            <Pessoa
              key={pessoa.perfil}
              pessoa={pessoa}
              ultima={pessoa.perfil === ultimo}
              escolher={escolher}
            />
          ))}
        </ul>
        <a className="link" href="#/lojas">
          Ver lojas em lista
        </a>
      </div>
    </div>
  )
}
