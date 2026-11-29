import React, { useState } from 'react'
import { AVATARES, fotoDoAvatar, nomeDe } from './avatares'

// Foto da pessoa; enquanto o arquivo não existir, mostra as iniciais
export default function Retrato({ pessoa }) {
  const [semFoto, setSemFoto] = useState(false)
  const iniciais = nomeDe(pessoa)
    .split(' ')
    .map((parte) => parte[0])
    .join('')
    .slice(0, 2)
  return (
    <span
      className="retrato"
      style={{ '--cor': AVATARES[pessoa.perfil]?.cor || '#4d5a4f' }}
      aria-hidden="true"
    >
      {semFoto ? (
        iniciais
      ) : (
        <img src={fotoDoAvatar(pessoa.perfil)} alt="" onError={() => setSemFoto(true)} />
      )}
    </span>
  )
}
