import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { gravarSessao, lerSessao } from '../api'
import { useConsulta } from '../useConsulta'
import { Aviso, Marca } from '../ui'
import { emFrenteAoTotem, FACHADAS, INICIO } from './layout'
import { montarPlacas } from './placas'
import { useRecomendacoes } from './useRecomendacoes'
import Cena from './Cena'
import Joystick from './Joystick'
import PainelClube from './PainelClube'
import PainelShopping from './PainelShopping'
import TotemRestaurante from './TotemRestaurante'
import { montarElenco, nomeDe } from './avatares'
import QuemEVoce from './QuemEVoce'
import Retrato from './Retrato'
import { escolherPerfil, jaEscolheu, usePerfil } from '../perfil'
import './praca.css'

const CHAVE = 'garfo:praca'
const RESTAURANTES = ['mexicano', 'indiano']

function Topo({ pessoa, bairros, bairro, escolherBairro, trocarDePessoa }) {
  return (
    <header className="topoPraca">
      <span className="palavra">
        <Marca plataforma />
        Garfo Certo
      </span>
      {pessoa && (
        <span className="quem">
          <Retrato key={pessoa.perfil} pessoa={pessoa} />
          <strong>{nomeDe(pessoa)}</strong>
          <button onClick={trocarDePessoa}>Trocar</button>
        </span>
      )}
      <label>
        Bairro
        <select
          value={bairro || ''}
          onChange={(evento) => {
            escolherBairro(evento.target.value)
            // Solta o foco do seletor para o WASD voltar a andar
            evento.target.blur()
          }}
        >
          {bairros.map((b) => (
            <option key={b.bairro} value={b.bairro}>
              {b.bairro}
            </option>
          ))}
        </select>
      </label>
      <a href="#/lojas">Ver lojas em lista</a>
    </header>
  )
}

export default function Praca() {
  const [salvo] = useState(() => lerSessao(CHAVE, {}))
  // Depois de recarregar a página, a tela "Quem é você?" volta a aparecer
  const [entrou, setEntrou] = useState(jaEscolheu)
  const perfil = usePerfil()
  const [bairroEscolhido, setBairroEscolhido] = useState(salvo.bairro)
  const [perto, setPerto] = useState(null)
  const [aberto, setAberto] = useState(null)
  const [saindo, setSaindo] = useState(false)
  // Muda a cada salto, para a câmera assumir a nova direção
  const [teleporte, setTeleporte] = useState(0)
  const [travado, setTravado] = useState(false)
  const [toque] = useState(() => matchMedia('(pointer: coarse)').matches)
  const posicao = useRef({ ...(salvo.posicao || INICIO) })
  const joystick = useRef({ frente: 0, lado: 0 })
  const area = useRef(null)

  const [exemplos, repetirExemplos] = useConsulta('praca/clientes-exemplo')
  const [bairros, repetirBairros] = useConsulta('praca/bairros')
  const [lojas, repetirLojas] = useConsulta('praca/lojas')
  const [cupons, repetirCupons] = useConsulta('cupons')

  const listaExemplos = exemplos.dados || []
  // O elenco já separa quem é jogável de quem será NPC
  const elenco = montarElenco(listaExemplos, perfil)
  const cliente = elenco.jogador
  const bairro = bairroEscolhido || cliente?.bairro
  const [recomendacoes, repetirRecomendacoes] = useRecomendacoes(
    Boolean(cliente),
    cliente?.id_cliente ?? null,
    bairro,
  )

  const placas = useMemo(
    () => montarPlacas(lojas.dados, recomendacoes.dados, cupons.dados?.cupons || []),
    [lojas.dados, recomendacoes.dados, cupons.dados],
  )

  const salvar = useCallback(
    (extra) => {
      gravarSessao(CHAVE, { bairro: bairroEscolhido, posicao: posicao.current, ...extra })
    },
    [bairroEscolhido],
  )

  // Guarda a posição ao sair da praça e ao recarregar a página
  useEffect(() => {
    salvar()
    const aoSair = () => salvar()
    window.addEventListener('pagehide', aoSair)
    return () => {
      window.removeEventListener('pagehide', aoSair)
      salvar()
    }
  }, [salvar])

  const abrir = useCallback((loja) => {
    document.exitPointerLock?.()
    joystick.current = { frente: 0, lado: 0 }
    setAberto(loja)
  }, [])

  const interagir = useCallback(() => {
    if (perto && !aberto && !saindo) abrir(perto)
  }, [perto, aberto, saindo, abrir])

  // Do Shopping para um restaurante: a tela escurece e a pessoa reaparece no totem dele
  const temporizador = useRef(null)
  const irAoTotem = useCallback(
    (loja) => {
      setAberto(null)
      setSaindo(true)
      temporizador.current = setTimeout(() => {
        const destino = emFrenteAoTotem(
          FACHADAS.find((f) => f.id === loja),
          2,
        )
        Object.assign(posicao.current, destino)
        setTeleporte((n) => n + 1)
        setSaindo(false)
        abrir(loja)
      }, 450)
    },
    [abrir],
  )
  useEffect(() => () => clearTimeout(temporizador.current), [])

  useEffect(() => {
    function tecla(evento) {
      if (evento.code !== 'KeyE' || evento.repeat || !entrou) return
      if (evento.target.closest?.('select, input, dialog')) return
      interagir()
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [entrou, interagir])

  useEffect(() => {
    const mudou = () => setTravado(Boolean(document.pointerLockElement))
    document.addEventListener('pointerlockchange', mudou)
    return () => {
      document.removeEventListener('pointerlockchange', mudou)
      document.exitPointerLock?.()
    }
  }, [])

  function travarMouse() {
    if (toque || aberto || saindo) return
    const tela = area.current.querySelector('canvas')
    // Alguns navegadores recusam a trava; as setas continuam girando a câmera
    tela?.requestPointerLock?.()?.catch?.(() => {})
  }

  function entrarComo(pessoa) {
    document.activeElement?.blur()
    // Outra pessoa começa do ponto inicial; a mesma continua de onde estava
    if (pessoa.perfil !== perfil) {
      Object.assign(posicao.current, INICIO)
      setBairroEscolhido(undefined)
      setTeleporte((n) => n + 1)
    }
    escolherPerfil(pessoa.perfil)
    setEntrou(true)
    travarMouse()
  }

  function trocarDePessoa() {
    document.exitPointerLock?.()
    joystick.current = { frente: 0, lado: 0 }
    setAberto(null)
    setEntrou(false)
  }

  const falhas = [
    [exemplos, repetirExemplos],
    [bairros, repetirBairros],
    [lojas, repetirLojas],
  ].filter(([estado]) => estado.erro)
  const fachadaPerto = FACHADAS.find((f) => f.id === perto)
  const preposicao = RESTAURANTES.includes(perto) ? 'da' : 'do'
  const acao = (toque ? 'Usar' : 'Aperte E para usar') + ' o totem ' + preposicao
  const fachadaAberta = FACHADAS.find((f) => f.id === aberto) || null

  return (
    <main className="praca">
      <div className="areaCena" ref={area} onClick={entrou ? travarMouse : undefined}>
        <Cena
          placas={placas}
          posicao={posicao}
          joystick={joystick}
          entrou={entrou}
          pausado={Boolean(aberto || saindo)}
          foco={fachadaAberta}
          teleporte={teleporte}
          aoAproximar={setPerto}
        />
      </div>

      {falhas.length > 0 && (
        <div className="falhaPraca">
          <Aviso
            texto={falhas[0][0].erro}
            repetir={() => falhas.forEach(([, repetir]) => repetir())}
          />
        </div>
      )}

      {!entrou && (
        <QuemEVoce
          pessoas={listaExemplos}
          estado={exemplos}
          repetir={repetirExemplos}
          ultimo={perfil}
          escolher={entrarComo}
        />
      )}

      {entrou && (
        <>
          <Topo
            pessoa={cliente}
            bairros={bairros.dados || []}
            bairro={bairro}
            escolherBairro={setBairroEscolhido}
            trocarDePessoa={trocarDePessoa}
          />
          {!toque && travado && <span className="mira" aria-hidden="true" />}
          {fachadaPerto && !aberto && !saindo && (
            <button className="interagir" onClick={interagir}>
              <kbd>E</kbd>
              {acao} {fachadaPerto.nome}
            </button>
          )}
          {!toque && !aberto && (
            <p className="ajudaPraca">
              {travado
                ? 'WASD anda · Shift corre · E interage · Esc solta o mouse'
                : 'Clique na praça para olhar com o mouse · WASD anda'}
            </p>
          )}
          {toque && <Joystick joystick={joystick} />}
        </>
      )}

      {RESTAURANTES.includes(aberto) && (
        <TotemRestaurante key={aberto} loja={aberto} fechar={() => setAberto(null)} />
      )}
      {aberto === 'shopping' && (
        <PainelShopping
          estado={recomendacoes}
          repetir={repetirRecomendacoes}
          fechar={() => setAberto((atual) => (atual === 'shopping' ? null : atual))}
          visitar={irAoTotem}
        />
      )}
      {aberto === 'clube' && (
        <PainelClube estado={cupons} repetir={repetirCupons} fechar={() => setAberto(null)} />
      )}

      <div className={'transicao' + (saindo ? ' ativa' : '')} aria-hidden="true" />
    </main>
  )
}
