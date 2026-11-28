import React, { useMemo } from 'react'
import { caixaEmMetros, paredeComVaos, placaExtrudada, retangulo } from './alvenaria'
import { FACHADA } from './layout'
import Letreiro from './Letreiro'
import Moeda from './Moeda'
import {
  Arbusto,
  Caixa,
  Casca,
  FRENTE,
  FUNDO,
  PAREDE,
  Sala,
  useDescarte,
  useImagem,
  useReflexoDoCeu,
  Vidro,
} from './pecas'
import { useTexturaRepetida } from './texturas'

const { largura: LARGURA } = FACHADA
const ALTURA = 7.2
// Pano de vidro do meio e porta de correr aberta
const VIDRACA = { meia: 4.35, topo: 5.55 }
const PORTA = { meia: 1.45, topo: 3 }
const PEDRA = [3, 3]
const ACO = '#2b3136'
const DOURADO = '#c9a45c'

// Vitrines das alas: [x, base, topo]
const VITRINES = [-5.43, 5.43].flatMap((x) => [
  [x, 0.5, 2.85],
  [x, 3.65, 5.3],
])
const LARGURA_DA_VITRINE = 1.74
const PROPORCAO_DA_IMAGEM = 1.5

// Recorta a imagem no meio, para preencher o vão sem esticar; um lado sai espelhado
function Mostruario({ imagem, x, base, topo }) {
  const textura = useMemo(() => {
    const copia = imagem.clone()
    const parte = Math.min(LARGURA_DA_VITRINE / (topo - base) / PROPORCAO_DA_IMAGEM, 1)
    copia.repeat.set(x < 0 ? parte : -parte, 1)
    copia.offset.set(x < 0 ? (1 - parte) / 2 : (1 + parte) / 2, 0)
    copia.needsUpdate = true
    return copia
  }, [imagem, x, base, topo])
  return (
    <mesh position={[x, (base + topo) / 2, FRENTE - PAREDE + 0.03]}>
      <planeGeometry args={[LARGURA_DA_VITRINE, topo - base]} />
      <meshBasicMaterial map={textura} toneMapped={false} />
    </mesh>
  )
}

function Aco({ posicao, tamanho }) {
  return <Caixa posicao={posicao} tamanho={tamanho} cor={ACO} metal={0.5} aspereza={0.4} />
}

function MolduraDeAco({ x, base, topo, largura }) {
  const meio = (base + topo) / 2
  return (
    <>
      {[base, topo].map((y) => (
        <Aco key={y} posicao={[x, y, FRENTE + 0.03]} tamanho={[largura + 0.12, 0.09, 0.12]} />
      ))}
      {[-largura / 2, largura / 2].map((dx) => (
        <Aco key={dx} posicao={[x + dx, meio, FRENTE + 0.03]} tamanho={[0.09, topo - base, 0.12]} />
      ))}
    </>
  )
}

// Folhas de vidro corridas para os lados, deixando a entrada aberta
function PortaDeCorrer({ reflexo }) {
  const folha = PORTA.meia
  return [-1, 1].map((lado) => (
    <group key={lado} position={[lado * (PORTA.meia + folha / 2 - 0.1), 0, 0.07]}>
      <Vidro
        reflexo={reflexo}
        posicao={[0, PORTA.topo / 2, FRENTE - 0.12]}
        tamanho={[folha, PORTA.topo - 0.1]}
        forca={0.2}
      />
      {[-folha / 2, folha / 2].map((dx) => (
        <Aco
          key={dx}
          posicao={[dx, PORTA.topo / 2, FRENTE - 0.12]}
          tamanho={[0.08, PORTA.topo, 0.07]}
        />
      ))}
      {[0.08, PORTA.topo - 0.06].map((y) => (
        <Aco key={y} posicao={[0, y, FRENTE - 0.12]} tamanho={[folha, 0.12, 0.07]} />
      ))}
      <Caixa
        posicao={[-lado * (folha / 2 - 0.16), 1.25, FRENTE - 0.06]}
        tamanho={[0.05, 0.7, 0.05]}
        cor="#dfe4e8"
        metal={0.6}
        aspereza={0.3}
      />
    </group>
  ))
}

function PanoDeVidro({ reflexo }) {
  const { meia, topo } = VIDRACA
  const lateral = meia - PORTA.meia
  return (
    <>
      {[-1, 1].map((lado) => (
        <Vidro
          key={lado}
          reflexo={reflexo}
          posicao={[lado * (PORTA.meia + lateral / 2), topo / 2, FRENTE - 0.2]}
          tamanho={[lateral, topo]}
          forca={0.13}
        />
      ))}
      <Vidro
        reflexo={reflexo}
        posicao={[0, (PORTA.topo + topo) / 2, FRENTE - 0.2]}
        tamanho={[PORTA.meia * 2, topo - PORTA.topo]}
        forca={0.13}
      />
      {[-meia, -2.9, -PORTA.meia, PORTA.meia, 2.9, meia].map((x) => (
        <Aco key={x} posicao={[x, topo / 2, FRENTE - 0.17]} tamanho={[0.08, topo, 0.1]} />
      ))}
      <Aco
        posicao={[0, (PORTA.topo + topo) / 2, FRENTE - 0.17]}
        tamanho={[0.08, topo - PORTA.topo, 0.1]}
      />
      {[PORTA.topo, 4.3, topo].map((y) => (
        <Aco key={y} posicao={[0, y, FRENTE - 0.17]} tamanho={[meia * 2, 0.09, 0.1]} />
      ))}
    </>
  )
}

// Cobertura sobre a entrada, com luzes embaixo
function Marquise() {
  return (
    <group position={[0, 3.18, FRENTE + 0.52]}>
      <Aco posicao={[0, 0, 0]} tamanho={[4.4, 0.16, 1.05]} />
      <Caixa posicao={[0, 0.1, 0.53]} tamanho={[4.4, 0.06, 0.04]} cor={DOURADO} metal={0.5} />
      {[-1.5, -0.5, 0.5, 1.5].map((x) => (
        <mesh key={x} position={[x, -0.09, 0.1]} rotation={[Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.11, 20]} />
          <meshBasicMaterial color="#fff2cf" toneMapped={false} />
        </mesh>
      ))}
      {[-1.9, 1.9].map((x) => (
        <mesh key={x} position={[x, 0.42, -0.1]} rotation={[-0.88, 0, 0]}>
          <cylinderGeometry args={[0.018, 0.018, 1.15, 8]} />
          <meshStandardMaterial color="#dfe4e8" metalness={0.6} roughness={0.3} />
        </mesh>
      ))}
    </group>
  )
}

export default function Shopping({ fachada, placa }) {
  const geometrias = useMemo(() => {
    const frente = paredeComVaos(
      LARGURA,
      ALTURA,
      (forma) => {
        forma.lineTo(-VIDRACA.meia, 0)
        forma.lineTo(-VIDRACA.meia, VIDRACA.topo)
        forma.lineTo(VIDRACA.meia, VIDRACA.topo)
        forma.lineTo(VIDRACA.meia, 0)
      },
      VITRINES.map(([x, base, topo]) =>
        retangulo(x - LARGURA_DA_VITRINE / 2, x + LARGURA_DA_VITRINE / 2, base, topo),
      ),
    )
    return {
      frente: placaExtrudada(frente, PAREDE, PEDRA),
      lado: caixaEmMetros(PAREDE, ALTURA, FRENTE - PAREDE - FUNDO, PEDRA),
      costas: caixaEmMetros(LARGURA, ALTURA, 0.2, PEDRA),
    }
  }, [])
  useDescarte(geometrias)
  const pedra = useTexturaRepetida('shopping/parede', 1)
  const vitrine = useImagem('/texturas/shopping/vitrine.webp')
  const reflexo = useReflexoDoCeu()
  const parede = <meshStandardMaterial {...pedra} color="#f1eee8" roughness={0.75} />

  return (
    <>
      <mesh
        geometry={geometrias.frente}
        position={[0, 0, FRENTE - PAREDE]}
        castShadow
        receiveShadow
      >
        {parede}
      </mesh>
      <Casca lado={geometrias.lado} costas={geometrias.costas} altura={ALTURA}>
        {parede}
      </Casca>

      {/* Átrio de dois andares atrás do vidro, fechado dos lados */}
      <Sala
        imagem="/texturas/shopping/interior.webp"
        largura={VIDRACA.meia * 2 + 0.2}
        forro={VIDRACA.topo + 0.05}
        piso="#d8d1c3"
        teto="#e9e5dc"
        tom="#ffffff"
        recorte={0.9}
      />
      {[-1, 1].map((lado) => (
        <Caixa
          key={lado}
          posicao={[lado * (VIDRACA.meia + 0.18), VIDRACA.topo / 2, (FRENTE - PAREDE + FUNDO) / 2]}
          tamanho={[0.16, VIDRACA.topo, FRENTE - PAREDE - FUNDO]}
          cor="#e6dfd2"
          brilho={0.15}
        />
      ))}
      {/* Vitrines nas paredes de dentro, nos dois andares */}
      {[-1, 1].flatMap((lado) =>
        [1.45, 4.1].map((y) => (
          <mesh
            key={lado + ',' + y}
            position={[lado * (VIDRACA.meia + 0.09), y, (FRENTE - PAREDE + FUNDO) / 2]}
            rotation={[0, (-lado * Math.PI) / 2, 0]}
          >
            <planeGeometry args={[2.9, 2.3]} />
            <meshBasicMaterial map={vitrine} color="#efe9df" toneMapped={false} />
          </mesh>
        )),
      )}
      {[-3.55, 3.55].map((x) => (
        <Arbusto key={x} posicao={[x, 0, 0.3]} vaso="#f2efe8" />
      ))}

      <PanoDeVidro reflexo={reflexo} />
      <PortaDeCorrer reflexo={reflexo} />
      <Marquise />

      {VITRINES.map(([x, base, topo]) => (
        <group key={x + ',' + base}>
          <Mostruario imagem={vitrine} x={x} base={base} topo={topo} />
          <Vidro
            reflexo={reflexo}
            posicao={[x, (base + topo) / 2, FRENTE - 0.08]}
            tamanho={[LARGURA_DA_VITRINE, topo - base]}
            forca={0.12}
          />
          <MolduraDeAco x={x} base={base} topo={topo} largura={LARGURA_DA_VITRINE} />
        </group>
      ))}

      {/* Faixa do nome, frisos e cobertura */}
      <Aco posicao={[0, 6.38, FRENTE + 0.04]} tamanho={[6.4, 1.46, 0.1]} />
      {[5.62, 7.14].map((y) => (
        <Caixa
          key={y}
          posicao={[0, y, FRENTE + 0.1]}
          tamanho={[6.5, 0.05, 0.04]}
          cor={DOURADO}
          metal={0.5}
          brilho={0.2}
        />
      ))}
      {[-1, 1].flatMap((lado) =>
        Array.from({ length: 9 }, (_, i) => (
          <Caixa
            key={lado + ',' + i}
            posicao={[lado * (3.5 + i * 0.35), 6.38, FRENTE + 0.1]}
            tamanho={[0.09, 1.46, 0.18]}
            cor="#9a6a42"
          />
        )),
      )}
      <Aco
        posicao={[0, ALTURA + 0.1, (FRENTE + FUNDO) / 2]}
        tamanho={[LARGURA + 0.3, 0.2, FRENTE - FUNDO + 0.25]}
      />
      <Caixa posicao={[0, 0.06, FRENTE + 0.45]} tamanho={[4.4, 0.12, 0.9]} cor="#cfc8bb" />
      {[-3.65, 3.65].map((x) => (
        <Arbusto key={x} posicao={[x, 0, FRENTE + 0.34]} vaso="#4a5157" />
      ))}

      <Letreiro fachada={fachada} posicao={[0, 6.38, FRENTE + 0.12]} />
      <Moeda {...placa} altura={8.65} frente={FRENTE - 0.4} fase={fachada.giro} />
    </>
  )
}
