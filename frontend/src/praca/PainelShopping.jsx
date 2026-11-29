import React from 'react'
import { casas } from '../casas'
import { Aviso } from '../ui'
import { numero } from './formato'
import Painel from './Painel'

function Cartao({ item, visitar }) {
  return (
    <li className="indicacao">
      <div className="linhaNome">
        <h4>{item.nome}</h4>
        <span className="estrela">
          {item.avaliado ? '★ ' + numero(item.nota_media) : 'Sem avaliação'}
        </span>
      </div>
      <p className="local">
        {item.culinaria} · {item.bairro}
      </p>
      <p className="motivo">{item.motivo}</p>
      <dl>
        <div>
          <dt>Nota ponderada</dt>
          <dd>{numero(item.nota_ponderada, 2)}</dd>
        </div>
        <div>
          <dt>Pontos do sinal + da avaliação</dt>
          <dd>
            {numero(item.pontos_sinal)} + {numero(item.pontos_avaliacao)} ={' '}
            <strong>{numero(item.pontuacao)}</strong>
          </dd>
        </div>
      </dl>
      {item.loja && (
        <button className="botao" onClick={() => visitar(item.loja)}>
          Ir ao totem da {casas[item.loja].nome}
        </button>
      )}
    </li>
  )
}

export default function PainelShopping({ estado, repetir, fechar, visitar }) {
  const dados = estado.dados
  const quem = dados?.cliente ? dados.cliente.nome : 'Visitante'
  return (
    <Painel
      loja="shopping"
      subtitulo={dados && 'Indicações para ' + quem + ' em ' + dados.bairro}
      fechar={fechar}
    >
      <div className="corpoTotem">
        {estado.carregando && <p role="status">Montando as indicações…</p>}
        {estado.erro && <Aviso texto={estado.erro} repetir={repetir} />}
        {dados?.grupos.map((grupo) => (
          <section key={grupo.grupo}>
            <h3>{grupo.titulo}</h3>
            {grupo.restaurantes.length ? (
              <ol className="indicacoes">
                {grupo.restaurantes.map((item) => (
                  <Cartao key={item.id_restaurante} item={item} visitar={visitar} />
                ))}
              </ol>
            ) : (
              <p className="vazio">Nada por aqui ainda.</p>
            )}
          </section>
        ))}
        {dados && (
          <details>
            <summary>Como a pontuação é calculada</summary>
            <p>{dados.calculo.pontuacao}</p>
            <p>Nota ponderada: {dados.calculo.nota_ponderada.formula}</p>
            <ul>
              {dados.limitacoes.map((texto) => (
                <li key={texto}>{texto}</li>
              ))}
            </ul>
          </details>
        )}
      </div>
    </Painel>
  )
}
