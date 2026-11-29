import { useEffect, useMemo, useState } from 'react'
import { CanvasTexture, SRGBColorSpace, TextureLoader } from 'three'

// Fontes do site precisam estar carregadas antes de desenhar no canvas
function useFontes() {
  const [prontas, setProntas] = useState(false)
  useEffect(() => {
    let ativo = true
    Promise.all([
      document.fonts.load('600 64px "Merriweather"'),
      document.fonts.load('600 64px "Montserrat Variable"'),
    ]).finally(() => ativo && setProntas(true))
    return () => {
      ativo = false
    }
  }, [])
  return prontas
}

// Textura desenhada em canvas; é refeita quando a chave muda
export function useTextura(largura, altura, desenhar, chave) {
  const fontes = useFontes()
  const textura = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = largura
    canvas.height = altura
    desenhar(canvas.getContext('2d'), largura, altura)
    const nova = new CanvasTexture(canvas)
    nova.colorSpace = SRGBColorSpace
    nova.anisotropy = 8
    return nova
  }, [largura, altura, chave, fontes])
  useEffect(() => () => textura.dispose(), [textura])
  return textura
}

// Imagem que pode ou não existir: sem o arquivo, quem chama mantém o desenho padrão
export function useImagemOpcional(endereco) {
  const [textura, setTextura] = useState(null)
  useEffect(() => {
    let ativo = true
    let criada
    new TextureLoader().load(
      endereco,
      (nova) => {
        if (!ativo) return nova.dispose()
        nova.colorSpace = SRGBColorSpace
        nova.anisotropy = 8
        criada = nova
        setTextura(nova)
      },
      undefined,
      () => {},
    )
    return () => {
      ativo = false
      criada?.dispose()
    }
  }, [endereco])
  return textura
}
