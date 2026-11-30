import { Suspense } from 'react'
import Pombos, { Migalhas, useMigalhas } from './Pombos'
import Senhora from './Senhora'

// Senhora no banco do leste jogando migalhas para os pombos
export default function CantoDosPombos({ posicao }) {
  const migalhas = useMigalhas()
  return (
    <>
      <Suspense fallback={null}>
        <Senhora migalhas={migalhas} />
      </Suspense>
      <Pombos migalhas={migalhas} posicao={posicao} />
      <Migalhas migalhas={migalhas} />
    </>
  )
}
