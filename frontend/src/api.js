const base = (import.meta.env.VITE_API_BASE || '').replace(/\/$/, '')

// O servidor gratuito desliga sem uso e leva até um minuto para voltar.
// Enquanto ele liga, o gateway responde 502/503 (ou 504 nas consultas sem efeito) sem JSON.
const ESPERAS_MS = [2000, 4000, 6000, 8000, 10000, 10000, 10000, 10000]

function esperar(ms, signal) {
  return new Promise((resolve, reject) => {
    const id = setTimeout(resolve, ms)
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(id)
        reject(new DOMException('Aborted', 'AbortError'))
      },
      { once: true },
    )
  })
}

const SEM_EFEITO = ['praca/recomendacoes']

function servidorLigando(resposta, method, caminho) {
  if (resposta.status === 502 || resposta.status === 503) return true
  return resposta.status === 504 && (method === 'GET' || SEM_EFEITO.includes(caminho))
}

export async function consultar(caminho, { method = 'GET', dados, signal } = {}) {
  let resposta
  for (let tentativa = 0; ; tentativa++) {
    try {
      resposta = await fetch(base + '/api/' + caminho, {
        method,
        signal,
        headers: dados ? { 'Content-Type': 'application/json' } : undefined,
        body: dados ? JSON.stringify(dados) : undefined,
      })
    } catch (erro) {
      if (erro.name === 'AbortError') throw erro
      throw new Error('Não foi possível conectar. Confira a conexão e tente novamente.')
    }
    if (!servidorLigando(resposta, method, caminho) || tentativa >= ESPERAS_MS.length) break
    await esperar(ESPERAS_MS[tentativa], signal)
  }
  const json = await resposta.json().catch(() => null)
  if (!resposta.ok || !json || json.ok === false) {
    throw new Error(
      json?.errors?.[0]?.message ||
        json?.resposta ||
        'O serviço está indisponível. Tente novamente.',
    )
  }
  return json
}

export function lerSessao(chave, padrao) {
  try {
    return JSON.parse(sessionStorage.getItem(chave)) ?? padrao
  } catch {
    return padrao
  }
}

export function gravarSessao(chave, dados) {
  try {
    sessionStorage.setItem(chave, JSON.stringify(dados))
  } catch {
    // Em navegadores com armazenamento restrito, a seleção permanece na memória.
  }
}
