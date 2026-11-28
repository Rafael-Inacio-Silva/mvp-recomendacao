import React, { useEffect, useRef } from 'react'
import { Icone } from '../ui'

// Janela sobre a praça; Esc ou o botão fecham
export default function Painel({ titulo, subtitulo, fechar, children }) {
  const janela = useRef(null)
  useEffect(() => {
    const elemento = janela.current
    if (!elemento.open) elemento.showModal()
  }, [])
  return (
    <dialog ref={janela} className="painel" onClose={fechar} aria-label={titulo}>
      <header>
        <div>
          <h2>{titulo}</h2>
          {subtitulo && <p>{subtitulo}</p>}
        </div>
        <button className="fechar" onClick={() => janela.current.close()} aria-label="Fechar">
          <Icone nome="remover" />
        </button>
      </header>
      <div className="corpoPainel">{children}</div>
    </dialog>
  )
}
