import React, { useState } from 'react'
import { casas, fotoProduto } from '../casas'
import { BotaoItem, ListaDoPedido, Miniatura } from '../ItensDoPedido'
import Conversa from '../Conversa'
import { Aviso, Icone } from '../ui'
import { useConsulta } from '../useConsulta'
import { usePedido } from '../usePedido'
import Painel from './Painel'

// Busca sem diferença de acentos, maiúsculas e minúsculas
const normalizar = (texto) => texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

function Prato({ loja, produto, selecionado, alterar }) {
  return (
    <li className="pratoTotem">
      <img loading="lazy" src={fotoProduto(loja, produto.item)} alt="" />
      <div>
        <h3>{produto.item}</h3>
        <details>
          <summary>Ver descrição</summary>
          <p>{produto.descricao}</p>
        </details>
        <BotaoItem item={produto.item} selecionado={selecionado} alterar={alterar} />
      </div>
    </li>
  )
}

function Menu({ loja, menu, repetir, carrinho, alterar }) {
  const [categoria, setCategoria] = useState('Todos')
  const [busca, setBusca] = useState('')
  const produtos = menu.dados?.itens || []
  const categorias = ['Todos', ...new Set(produtos.map((p) => p.categoria))]
  const termo = normalizar(busca.trim())
  const filtrados = produtos.filter(
    (p) =>
      (categoria === 'Todos' || p.categoria === categoria) && normalizar(p.item).includes(termo),
  )

  if (menu.erro) return <Aviso texto={menu.erro} repetir={repetir} />
  if (menu.carregando) return <p role="status">Carregando o cardápio…</p>
  return (
    <>
      <div className="filtrosTotem">
        <label className="busca">
          <Icone nome="busca" tam={17} />
          <input
            type="search"
            aria-label="Buscar no cardápio"
            placeholder="Buscar prato"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
          />
        </label>
        <div className="categorias" aria-label="Categorias">
          {categorias.map((c) => (
            <button
              key={c}
              className={categoria === c ? 'ativo' : ''}
              aria-pressed={categoria === c}
              onClick={() => setCategoria(c)}
            >
              {c}
            </button>
          ))}
        </div>
      </div>
      {!filtrados.length && <p className="vazio">Nenhum item encontrado.</p>}
      <ul className="pratosTotem">
        {filtrados.map((p) => (
          <Prato
            key={p.item}
            loja={loja}
            produto={p}
            selecionado={carrinho.includes(p.item)}
            alterar={alterar}
          />
        ))}
      </ul>
    </>
  )
}

function Sugestao({ loja, sugestao, alterar }) {
  return (
    <article className="sugestao">
      <Miniatura loja={loja} item={sugestao.item} />
      <div>
        <h3>{sugestao.item}</h3>
        <p>{sugestao.frase}</p>
      </div>
      <BotaoItem item={sugestao.item} alterar={alterar} />
    </article>
  )
}

function MeuPedido({ loja, carrinho, alterar, sugestoes, repetir }) {
  const lista = sugestoes.dados?.sugestoes || []
  return (
    <>
      <ListaDoPedido loja={loja} carrinho={carrinho} remover={alterar} />
      {carrinho.length > 0 && (
        <section aria-live="polite">
          <h3 className="tituloSugestoes">
            <Icone nome="brilho" tam={18} /> {tituloDe(lista)}
          </h3>
          {sugestoes.erro && <Aviso texto={sugestoes.erro} repetir={repetir} />}
          {sugestoes.carregando && <p>Buscando combinações…</p>}
          {sugestoes.dados && !lista.length && (
            <p>Você já explorou todas as sugestões disponíveis.</p>
          )}
          {lista.map((s) => (
            <Sugestao key={s.item} loja={loja} sugestao={s} alterar={alterar} />
          ))}
        </section>
      )}
      <p className="nota">Carrinho de demonstração</p>
    </>
  )
}

// Sem regra para o carrinho, a API completa com os mais pedidos, e o título diz isso
const tituloDe = (lista) =>
  lista.some((s) => s.origem === 'regra') ? 'Combina com seu pedido' : 'Mais pedidos da casa'

// Faixa fixa com a primeira sugestão, visível enquanto a pessoa escolhe
function Combina({ loja, carrinho, sugestoes, alterar, verTodas }) {
  if (!carrinho.length) {
    return (
      <div className="combina dica">
        <Icone nome="brilho" tam={18} /> Adicione um prato para ver o que combina com ele.
      </div>
    )
  }
  const lista = sugestoes.dados?.sugestoes || []
  if (!lista.length) return null
  return (
    <div className="combina" aria-live="polite">
      <div className="rotuloCombina">
        <strong>
          <Icone nome="brilho" tam={16} /> {tituloDe(lista.slice(0, 1))}
        </strong>
        {lista.length > 1 && (
          <button className="link" onClick={verTodas}>
            Ver as {lista.length} sugestões
          </button>
        )}
      </div>
      <Sugestao loja={loja} sugestao={lista[0]} alterar={alterar} />
    </div>
  )
}

// O pedido inteiro acontece no totem, com as mesmas consultas da página da loja
export default function TotemRestaurante({ loja, fechar }) {
  const [aba, setAba] = useState('cardapio')
  const [lojas, repetirLojas] = useConsulta('lojas')
  const [menu, recarregarMenu] = useConsulta('lojas/' + loja + '/cardapio')
  const { carrinho, alterar, sugestoes, repetirSugestoes } = usePedido(loja, true)
  const casa = casas[loja]
  const dados = lojas.dados?.find((l) => l.loja === loja)
  const abas = [
    ['cardapio', 'prato', 'Cardápio'],
    ['pedido', 'sacola', 'Meu pedido (' + carrinho.length + ')'],
    ['atendente', 'conversa', dados?.atendente || 'Atendente'],
  ]

  return (
    <Painel
      loja={loja}
      subtitulo={casa.cozinha}
      fechar={fechar}
      rodape={
        <>
          {aba === 'cardapio' && (
            <Combina
              loja={loja}
              carrinho={carrinho}
              sugestoes={sugestoes}
              alterar={alterar}
              verTodas={() => setAba('pedido')}
            />
          )}
          <nav className="abasTotem" aria-label="Seções do totem">
            {abas.map(([id, icone, nome]) => (
              <button key={id} aria-pressed={aba === id} onClick={() => setAba(id)}>
                <Icone nome={icone} />
                {nome}
              </button>
            ))}
          </nav>
        </>
      }
    >
      {/* As seções ficam montadas, para manter o filtro e a conversa ao trocar de aba */}
      <div className="corpoTotem" hidden={aba !== 'cardapio'}>
        <Menu
          loja={loja}
          menu={menu}
          repetir={recarregarMenu}
          carrinho={carrinho}
          alterar={alterar}
        />
      </div>
      <div className="corpoTotem" hidden={aba !== 'pedido'}>
        <MeuPedido
          loja={loja}
          carrinho={carrinho}
          alterar={alterar}
          sugestoes={sugestoes}
          repetir={repetirSugestoes}
        />
      </div>
      <div className="corpoTotem conversaTotem" hidden={aba !== 'atendente'}>
        {lojas.erro && <Aviso texto={lojas.erro} repetir={repetirLojas} />}
        {dados && <Conversa loja={dados} casa={casa} ativa={aba === 'atendente'} />}
      </div>
    </Painel>
  )
}
