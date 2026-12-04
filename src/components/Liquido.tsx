import { useEffect, useRef } from 'react'

// Linhas de dados que aparecem por baixo do nome, no lugar do fundo liso.
const LINHAS = [
  '{"veiculo":"B31045","linha":"371","velocidade":34,"registrado_em":"10:04:12"}',
  'dbt test --select stg_precos  ✓ not_null  ✓ accepted_range  ✓ unique',
  '{"emitente_cnpj":"11222333000181","valor_total":54.70,"itens":3}',
  'kafka  posicoes  particao=2  offset=1849302  lag=0',
  'INSERT 0 412  ON CONFLICT (cidade, veiculo, registrado_em) DO NOTHING',
  'airflow  anp_mensal  baixar >> carregar >> dbt_build >> testes   success',
  'janela 10:00–10:05  linha 371  vel_media 18,4 km/h  amostras 211',
]

const cor = (nome: string) => getComputedStyle(document.documentElement).getPropertyValue(nome).trim()

/**
 * Cursor líquido: o ponteiro deixa um rastro de gotas que se fundem (metaballs) e, dentro delas,
 * aparece uma segunda imagem do hero, o nome em azul sobre linhas de dados. As gotas são desenhadas
 * borradas numa máscara pequena e passam por um limiar de alfa, o que faz as bordas se fundirem
 * como líquido; a máscara ampliada recorta a segunda imagem.
 */
export default function Liquido({ alvo }: { alvo: React.RefObject<HTMLElement | null> }) {
  const tela = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const hero = alvo.current
    const canvas = tela.current
    if (!hero || !canvas) return
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const ESCALA = 0.25 // a máscara é calculada em 1/4 da resolução
    const mascara = document.createElement('canvas')
    const mctx = mascara.getContext('2d', { willReadFrequently: true })!
    const fundo = document.createElement('canvas')
    const fctx = fundo.getContext('2d')!
    const letras = Array.from(hero.querySelectorAll<HTMLElement>('.letra'))

    let w = 0
    let h = 0
    let dpr = 1
    const pintarFundo = () => {
      fundo.width = canvas.width
      fundo.height = canvas.height
      fctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      fctx.fillStyle = cor('--code-bg') || '#0b1320'
      fctx.fillRect(0, 0, w, h)
      fctx.font = `500 12px ${cor('--mono') || 'monospace'}`
      fctx.fillStyle = cor('--accent') || '#8ccaff'
      fctx.globalAlpha = 0.34
      const passo = 22
      for (let y = 18, i = 0; y < h; y += passo, i++) {
        const t = LINHAS[i % LINHAS.length]
        const x0 = -((i * 137) % 400)
        for (let x = x0; x < w; x += fctx.measureText(t).width + 40) fctx.fillText(t, x, y)
      }
      fctx.globalAlpha = 1
    }
    const medir = () => {
      const r = hero.getBoundingClientRect()
      dpr = Math.min(2, window.devicePixelRatio || 1)
      w = r.width
      h = r.height
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      mascara.width = Math.ceil(w * ESCALA)
      mascara.height = Math.ceil(h * ESCALA)
      pintarFundo()
    }

    type Gota = { x: number; y: number; r: number }
    const gotas: Gota[] = []
    let px = 0
    let py = 0
    let ultimoX = 0
    let ultimoY = 0
    let dentro = false
    let raf = 0

    const desenharMascara = () => {
      const mw = mascara.width
      const mh = mascara.height
      mctx.clearRect(0, 0, mw, mh)
      mctx.filter = 'blur(5px)'
      mctx.fillStyle = '#000'
      for (const g of gotas) {
        mctx.beginPath()
        mctx.arc(g.x * ESCALA, g.y * ESCALA, g.r * ESCALA, 0, Math.PI * 2)
        mctx.fill()
      }
      mctx.filter = 'none'
      // limiar suave no alfa: é isso que funde as gotas
      const img = mctx.getImageData(0, 0, mw, mh)
      const d = img.data
      for (let i = 3; i < d.length; i += 4) {
        const a = d[i]
        d[i] = a < 90 ? 0 : a > 140 ? 255 : ((a - 90) / 50) * 255
      }
      mctx.putImageData(img, 0, 0)
    }

    const quadro = () => {
      raf = 0
      // nova gota quando o ponteiro andou o bastante; o tamanho cresce com a velocidade
      if (dentro) {
        const dist = Math.hypot(px - ultimoX, py - ultimoY)
        if (dist > 6 || gotas.length === 0) {
          gotas.push({ x: px, y: py, r: Math.min(95, 52 + dist * 0.9) })
          ultimoX = px
          ultimoY = py
        }
      }
      for (const g of gotas) g.r *= dentro ? 0.955 : 0.9
      while (gotas.length && gotas[0].r < 4) gotas.shift()
      if (gotas.length > 70) gotas.splice(0, gotas.length - 70)

      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      if (!gotas.length) return

      desenharMascara()
      ctx.drawImage(fundo, 0, 0)
      // o nome, desenhado letra a letra onde cada letra está agora (inclusive com o efeito de proximidade)
      const base = hero.getBoundingClientRect()
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.fillStyle = cor('--accent') || '#8ccaff'
      for (const l of letras) {
        const r = l.getBoundingClientRect()
        const cs = getComputedStyle(l)
        ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`
        const m = ctx.measureText(l.textContent ?? '')
        const asc = m.fontBoundingBoxAscent ?? parseFloat(cs.fontSize) * 0.8
        const desc = m.fontBoundingBoxDescent ?? parseFloat(cs.fontSize) * 0.2
        const y = r.top - base.top + (r.height - (asc + desc)) / 2 + asc
        ctx.fillText(l.textContent ?? '', r.left - base.left, y)
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.globalCompositeOperation = 'destination-in'
      ctx.imageSmoothingEnabled = true
      ctx.drawImage(mascara, 0, 0, canvas.width, canvas.height)
      ctx.globalCompositeOperation = 'source-over'
      raf = requestAnimationFrame(quadro)
    }
    const pedir = () => { if (!raf) raf = requestAnimationFrame(quadro) }

    const mover = (e: PointerEvent) => {
      const r = hero.getBoundingClientRect()
      px = e.clientX - r.left
      py = e.clientY - r.top
      // só sobre o nome: o índice de projetos e o texto continuam legíveis
      const titulo = hero.querySelector('.hero__title')?.getBoundingClientRect()
      dentro = !!titulo && e.clientY > titulo.top - 40 && e.clientX > titulo.left - 40
      if (!gotas.length && dentro) { ultimoX = px; ultimoY = py }
      pedir()
    }
    const sair = () => { dentro = false; pedir() }
    const repintar = () => { medir(); pedir() }

    medir()
    const ro = new ResizeObserver(repintar)
    ro.observe(hero)
    hero.addEventListener('pointermove', mover)
    hero.addEventListener('pointerleave', sair)
    window.addEventListener('estilo', repintar)
    const tema = new MutationObserver(repintar)
    tema.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      tema.disconnect()
      hero.removeEventListener('pointermove', mover)
      hero.removeEventListener('pointerleave', sair)
      window.removeEventListener('estilo', repintar)
    }
  }, [alvo])

  return <canvas ref={tela} className="liquido" aria-hidden />
}
