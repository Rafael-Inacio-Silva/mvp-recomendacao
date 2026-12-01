import React, { useEffect, useRef } from 'react'
import { Icone } from '../ui'
import { TEMAS } from './temas'

// Tela do totem ou da conversa sobre a praça; Esc ou o botão fecham
export default function Painel({
  loja,
  titulo,
  subtitulo,
  rotulo,
  classe = '',
  fechar,
  rodape,
  children,
}) {
  const janela = useRef(null)
  const tema = TEMAS[loja]
  useEffect(() => {
    const elemento = janela.current
    if (!elemento.open) elemento.showModal()
  }, [])
  return (
    <dialog
      ref={janela}
      className={'totem ' + loja + ' ' + classe}
      style={{
        '--tema': tema.cor,
        '--tema-escuro': tema.escuro,
        '--moldura': tema.moldura,
        '--filete': tema.filete,
      }}
      onClose={fechar}
      aria-label={rotulo || 'Totem ' + (titulo || tema.titulo)}
    >
      <div className="telaTotem">
        <header>
          <div>
            <h2>{titulo || tema.titulo}</h2>
            {subtitulo && <p>{subtitulo}</p>}
          </div>
          <button
            className="fechar"
            onClick={() => janela.current.close()}
            aria-label={rotulo ? 'Encerrar a conversa' : 'Fechar o totem'}
          >
            <Icone nome="remover" />
          </button>
        </header>
        {children}
        {rodape}
      </div>
    </dialog>
  )
}
