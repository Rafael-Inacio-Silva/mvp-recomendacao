import React, { useRef, useState } from 'react'

const RAIO = 46

// Alavanca na tela para andar no celular
export default function Joystick({ joystick }) {
  const [pino, setPino] = useState({ x: 0, y: 0 })
  const toque = useRef(null)

  function mover(evento) {
    if (toque.current !== evento.pointerId) return
    const caixa = evento.currentTarget.getBoundingClientRect()
    let x = evento.clientX - (caixa.left + caixa.width / 2)
    let y = evento.clientY - (caixa.top + caixa.height / 2)
    const distancia = Math.hypot(x, y)
    if (distancia > RAIO) {
      x *= RAIO / distancia
      y *= RAIO / distancia
    }
    setPino({ x, y })
    joystick.current = { frente: -y / RAIO, lado: x / RAIO }
  }
  function comecar(evento) {
    toque.current = evento.pointerId
    evento.currentTarget.setPointerCapture(evento.pointerId)
    mover(evento)
  }
  function parar(evento) {
    if (toque.current !== evento.pointerId) return
    toque.current = null
    setPino({ x: 0, y: 0 })
    joystick.current = { frente: 0, lado: 0 }
  }

  return (
    <div
      className="joystick"
      role="application"
      aria-label="Alavanca para andar"
      onPointerDown={comecar}
      onPointerMove={mover}
      onPointerUp={parar}
      onPointerCancel={parar}
    >
      <span style={{ transform: `translate(${pino.x}px, ${pino.y}px)` }} />
    </div>
  )
}
