import React from 'react'
import { casas } from '../casas'
import { data } from './formato'
import Painel from './Painel'

export default function PainelClube({ estado, repetir, fechar }) {
  const cupons = estado.dados?.cupons || []
  return (
    <Painel loja="clube" subtitulo="Garfo Certo · cupons de desconto" fechar={fechar}>
      <div className="corpoTotem">
        {estado.carregando && <p role="status">Procurando cupons…</p>}
        {!estado.carregando && !cupons.length && (
          <div className="semCupons">
            <h3>Os cupons estão a caminho</h3>
            <p>
              {estado.erro
                ? 'Não deu para consultar os cupons agora.'
                : 'Ainda não há cupons por aqui. Volte em breve!'}
            </p>
            <button className="contorno" onClick={repetir}>
              Conferir de novo
            </button>
          </div>
        )}
        {cupons.length > 0 && (
          <ul className="cupons">
            {cupons.map((cupom) => (
              <li key={cupom.codigo}>
                <strong className="desconto">{cupom.desconto}</strong>
                <div>
                  <h4>{cupom.titulo}</h4>
                  <p>{cupom.descricao}</p>
                  <p className="local">
                    {cupom.loja
                      ? casas[cupom.loja]?.nome || cupom.loja
                      : 'Vale em qualquer restaurante'}
                    {cupom.validade && ' · até ' + data(cupom.validade)}
                  </p>
                  <code>{cupom.codigo}</code>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Painel>
  )
}
