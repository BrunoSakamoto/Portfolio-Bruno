import { useEffect } from 'react'

/**
 * Efeito gênio: a velocidade da rolagem vira --genie no <html> (de -1 a 1, com sinal da direção).
 * Os cartões com .genie se espremem como uma janela do Mac minimizando enquanto a página corre e
 * voltam ao formato quando a rolagem para (o valor decai suavemente a cada quadro).
 */
export function useGenie() {
  useEffect(() => {
    const raiz = document.documentElement
    const reduzido = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const teto = reduzido ? 0.35 : 1
    let ultimoY = window.scrollY
    let ultimoT = performance.now()
    let alvo = 0
    let valor = 0
    let raf = 0

    const quadro = () => {
      raf = 0
      valor += (alvo - valor) * 0.25
      alvo *= 0.9 // sem novos eventos de rolagem, o alvo volta a zero
      if (Math.abs(valor) < 0.002 && Math.abs(alvo) < 0.002) {
        valor = 0
        raiz.style.setProperty('--genie', '0')
        return
      }
      raiz.style.setProperty('--genie', valor.toFixed(3))
      raf = requestAnimationFrame(quadro)
    }
    const rolar = () => {
      const agora = performance.now()
      const dt = Math.max(8, agora - ultimoT)
      const v = (window.scrollY - ultimoY) / dt // px por ms
      ultimoY = window.scrollY
      ultimoT = agora
      alvo = Math.max(-teto, Math.min(teto, v / 2.5))
      if (!raf) raf = requestAnimationFrame(quadro)
    }
    window.addEventListener('scroll', rolar, { passive: true })
    return () => {
      window.removeEventListener('scroll', rolar)
      cancelAnimationFrame(raf)
    }
  }, [])
}
