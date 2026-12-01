import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { gravarSessao, lerSessao } from '../api'
import { useConsulta } from '../useConsulta'
import { Aviso, LogoFoodVille } from '../ui'
import { ATENDENTES, emFrenteAoTotem, FACHADAS, INICIO } from './layout'
import { montarPlacas } from './placas'
import { useRecomendacoes } from './useRecomendacoes'
import Cena from './Cena'
import Joystick from './Joystick'
import PainelClube from './PainelClube'
import PainelShopping from './PainelShopping'
import TotemRestaurante from './TotemRestaurante'
import PainelAtendente from './PainelAtendente'
import { montarElenco, nomeDe } from './avatares'
import QuemEVoce from './QuemEVoce'
import { useSons } from './useSons'
import Retrato from './Retrato'
import { escolherPerfil, jaEscolheu, usePerfil } from '../perfil'
import './praca.css'

const CHAVE = 'garfo:praca'
const RESTAURANTES = ['mexicano', 'indiano']

function Topo({ pessoa, bairro, trocarDePessoa }) {
  return (
    <header className="topoPraca">
      <span className="palavra">
        <LogoFoodVille />
      </span>
      {pessoa && (
        <span className="quem">
          <Retrato key={pessoa.perfil} pessoa={pessoa} />
          <strong>{nomeDe(pessoa)}</strong>
          <button onClick={trocarDePessoa}>Trocar</button>
        </span>
      )}
      {bairro && (
        <span className="bairroPraca">
          Bairro <strong>{bairro}</strong>
        </span>
      )}
    </header>
  )
}

export default function Praca() {
  const [salvo] = useState(() => lerSessao(CHAVE, {}))
  // Depois de recarregar a página, a tela "Quem é você?" volta a aparecer
  const [entrou, setEntrou] = useState(jaEscolheu)
  const perfil = usePerfil()
  const [perto, setPerto] = useState(null)
  const [aberto, setAberto] = useState(null)
  const [saindo, setSaindo] = useState(false)
  // Muda a cada salto, para a câmera assumir a nova direção
  const [teleporte, setTeleporte] = useState(0)
  const [toque] = useState(() => matchMedia('(pointer: coarse)').matches)
  const posicao = useRef({ ...(salvo.posicao || INICIO) })
  const joystick = useRef({ frente: 0, lado: 0 })
  const area = useRef(null)

  const [exemplos, repetirExemplos] = useConsulta('praca/clientes-exemplo')
  const [lojas, repetirLojas] = useConsulta('praca/lojas')
  const [cupons, repetirCupons] = useConsulta('cupons')

  const listaExemplos = exemplos.dados || []
  // O elenco já separa quem é jogável de quem será NPC
  const elenco = montarElenco(listaExemplos, perfil)
  const cliente = elenco.jogador
  // Cada pessoa fica no próprio bairro
  const bairro = cliente?.bairro
  const [recomendacoes, repetirRecomendacoes] = useRecomendacoes(
    Boolean(cliente),
    cliente?.id_cliente ?? null,
    bairro,
  )

  const placas = useMemo(
    () => montarPlacas(lojas.dados, recomendacoes.dados, cupons.dados?.cupons || []),
    [lojas.dados, recomendacoes.dados, cupons.dados],
  )

  const salvar = useCallback(() => {
    gravarSessao(CHAVE, { posicao: posicao.current })
  }, [])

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
    joystick.current = { frente: 0, lado: 0 }
    setAberto(loja)
  }, [])

  const interagir = useCallback(() => {
    if (perto && !aberto && !saindo) abrir(perto)
  }, [perto, aberto, saindo, abrir])

  // Do Shopping para um restaurante: a tela escurece e a pessoa reaparece no totem dele
  // Só depois da escolha da pessoa: o clique libera o áudio no navegador
  useSons(posicao, entrou)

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

  function entrarComo(pessoa) {
    document.activeElement?.blur()
    // Outra pessoa começa do ponto inicial; a mesma continua de onde estava
    if (pessoa.perfil !== perfil) {
      Object.assign(posicao.current, INICIO)
      setTeleporte((n) => n + 1)
    }
    escolherPerfil(pessoa.perfil)
    setEntrou(true)
  }

  function trocarDePessoa() {
    joystick.current = { frente: 0, lado: 0 }
    setAberto(null)
    setEntrou(false)
  }

  const falhas = [
    [exemplos, repetirExemplos],
    [lojas, repetirLojas],
  ].filter(([estado]) => estado.erro)
  // 'chat:<loja>' é a conversa com a atendente; os demais ids são os totens
  const lojaDe = (id) => id?.replace('chat:', '')
  const conversaCom = aberto?.startsWith('chat:') ? lojaDe(aberto) : null
  const fachadaPerto = FACHADAS.find((f) => f.id === lojaDe(perto))
  const preposicao = RESTAURANTES.includes(perto) ? 'da' : 'do'
  const acao = perto?.startsWith('chat:')
    ? (toque ? 'Conversar' : 'Aperte E para conversar') + ' com ' + ATENDENTES[lojaDe(perto)].nome
    : (toque ? 'Usar' : 'Aperte E para usar') + ' o totem ' + preposicao + ' ' + fachadaPerto?.nome
  // O foco leva a câmera até o totem ou até a atendente
  const fachadaDoFoco = FACHADAS.find((f) => f.id === lojaDe(aberto))
  const focoDaConversa = useMemo(
    () => conversaCom && { ...FACHADAS.find((f) => f.id === conversaCom), conversa: true },
    [conversaCom],
  )
  const fachadaAberta = focoDaConversa || fachadaDoFoco || null

  return (
    <main className="praca">
      <div className="areaCena" ref={area}>
        <Cena
          placas={placas}
          perfil={entrou ? cliente?.perfil : null}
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
          <Topo pessoa={cliente} bairro={bairro} trocarDePessoa={trocarDePessoa} />
          {fachadaPerto && !aberto && !saindo && (
            <button className="interagir" onClick={interagir}>
              <kbd>E</kbd>
              {acao}
            </button>
          )}
          {!toque && !aberto && (
            <p className="ajudaPraca">Arraste para olhar · WASD anda · Shift corre · E interage</p>
          )}
          {toque && <Joystick joystick={joystick} />}
        </>
      )}

      {RESTAURANTES.includes(aberto) && (
        <TotemRestaurante key={aberto} loja={aberto} fechar={() => setAberto(null)} />
      )}
      {conversaCom && (
        <PainelAtendente key={aberto} loja={conversaCom} fechar={() => setAberto(null)} />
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
