import React, { useEffect, useRef } from 'react'
import { Icone } from '../ui'
import { TEMAS } from './temas'

// Tela do totem ampliada sobre a praça; Esc ou o botão fecham
export default function Painel({ loja, titulo, subtitulo, fechar, rodape, children }) {
  const janela = useRef(null)
  const tema = TEMAS[loja]
  useEffect(() => {
    const elemento = janela.current
    if (!elemento.open) elemento.showModal()
  }, [])
  return (
    <dialog
      ref={janela}
      className={'totem ' + loja}
      style={{
        '--tema': tema.cor,
        '--tema-escuro': tema.escuro,
        '--moldura': tema.moldura,
        '--filete': tema.filete,
      }}
      onClose={fechar}
      aria-label={'Totem ' + (titulo || tema.titulo)}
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
            aria-label="Fechar o totem"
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
