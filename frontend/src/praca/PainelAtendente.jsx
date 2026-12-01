import React from 'react'
import { casas } from '../casas'
import Conversa from '../Conversa'
import { Aviso } from '../ui'
import { useConsulta } from '../useConsulta'
import { ATENDENTES } from './layout'
import Painel from './Painel'

// Chat da loja, aberto ao falar com a atendente na praça
export default function PainelAtendente({ loja, fechar }) {
  const [lojas, repetirLojas] = useConsulta('lojas')
  const casa = casas[loja]
  const dados = lojas.dados?.find((l) => l.loja === loja)
  const { nome } = ATENDENTES[loja]

  return (
    <Painel
      loja={loja}
      titulo={nome}
      subtitulo={'Atendente · ' + casa.nome}
      rotulo={'Conversa com ' + nome}
      classe="atendimento"
      fechar={fechar}
    >
      <div className="corpoTotem conversaTotem">
        {lojas.erro && <Aviso texto={lojas.erro} repetir={repetirLojas} />}
        {lojas.carregando && <p role="status">Chamando a atendente…</p>}
        {dados && <Conversa loja={dados} casa={casa} ativa />}
      </div>
    </Painel>
  )
}
