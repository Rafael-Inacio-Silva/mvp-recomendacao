import React from 'react'
import { foto, rota } from './casas'
import { Icone } from './ui'
import Conversa from './Conversa'

const TEMAS = [
  ['prato', 'Cardápio e ingredientes'],
  ['brilho', 'Combinações de pedidos'],
  ['local', 'Horários e informações da loja'],
]

// Página da conversa
export default function Chat({ loja, casa, ativa }) {
  return (
    <section hidden={!ativa}>
      <div className="hero chatHero" style={{ '--capa': 'url(' + foto(casa.capaChat) + ')' }}>
        <div className="largura">
          <a className="link" href={rota(loja.loja)}>
            <Icone nome="voltar" /> Voltar ao cardápio
          </a>
          <h1>Converse com a {loja.atendente}</h1>
          <p>Sua assistente da {casa.nome}.</p>
        </div>
      </div>

      <div className="largura colChat">
        <Conversa loja={loja} casa={casa} ativa={ativa} />

        <aside className="painel ajuda">
          <h2>Posso ajudar com</h2>
          {TEMAS.map(([icone, tema]) => (
            <p key={tema}>
              <Icone nome={icone} />
              {tema}
            </p>
          ))}
        </aside>
      </div>
    </section>
  )
}
