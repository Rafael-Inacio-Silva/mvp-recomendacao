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
import './praca.css'

const CHAVE = 'garfo:praca'
const PERFIL_PADRAO = 'explorador'
const RESTAURANTES = ['mexicano', 'indiano']

function Topo({ exemplos, bairros, cliente, bairro, escolherCliente, escolherBairro }) {
  // Solta o foco do seletor para o WASD voltar a andar
  const escolher = (acao) => (evento) => {
    acao(evento.target.value)
    evento.target.blur()
  }
  return (
    <header className="topoPraca">
      <span className="palavra">
        <Marca plataforma />
        Garfo Certo
      </span>
      <label>
        Cliente
        <select value={cliente?.perfil || ''} onChange={escolher(escolherCliente)}>
          {exemplos.map((e) => (
            <option key={e.perfil} value={e.perfil}>
              {(e.nome || 'Visitante') + ' — ' + e.descricao}
            </option>
          ))}
        </select>
      </label>
      <label>
        Bairro
        <select value={bairro || ''} onChange={escolher(escolherBairro)}>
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
  const [entrou, setEntrou] = useState(Boolean(salvo.entrou))
  const [escolha, setEscolha] = useState({ perfil: salvo.perfil, bairro: salvo.bairro })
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
  const cliente =
    listaExemplos.find((e) => e.perfil === escolha.perfil) ||
    listaExemplos.find((e) => e.perfil === PERFIL_PADRAO) ||
    listaExemplos[0]
  const bairro = escolha.bairro || cliente?.bairro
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
      gravarSessao(CHAVE, { entrou, ...escolha, posicao: posicao.current, ...extra })
    },
    [entrou, escolha],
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

  function entrar() {
    document.activeElement?.blur()
    setEntrou(true)
    travarMouse()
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
        <div className="boasVindas">
          <div>
            <span className="palavra">
              <Marca plataforma />
              Garfo Certo
            </span>
            <h1>Onde pedir hoje?</h1>
            <p>
              Passeie pela praça e use os totens: monte um pedido na Sabor na Mesa ou na Casa
              Masala, veja indicações no Shopping e passe no Clube.
            </p>
            <button className="botao" onClick={entrar}>
              Entrar na praça
            </button>
            <p className="dicaEntrada">
              {toque
                ? 'Use a alavanca para andar e arraste a tela para olhar.'
                : 'WASD anda, o mouse olha e a tecla E interage.'}
            </p>
            <a className="link" href="#/lojas">
              Ver lojas em lista
            </a>
          </div>
        </div>
      )}

      {entrou && (
        <>
          <Topo
            exemplos={listaExemplos}
            bairros={bairros.dados || []}
            cliente={cliente}
            bairro={bairro}
            escolherCliente={(perfil) => setEscolha({ perfil })}
            escolherBairro={(novo) => setEscolha({ perfil: cliente?.perfil, bairro: novo })}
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
