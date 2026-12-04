import { useEffect, useRef, type CSSProperties } from 'react'
import { useScroll, useSpring } from 'framer-motion'
import { projects } from '../data/projects'
import Titulo from './Titulo'

// Duas faces por projeto: o nome e um fato real tirado do README de cada um.
const FATOS: Record<string, { grande: string; texto: string }> = {
  anp: { grande: '2,1 mi', texto: 'coletas de preço no DuckDB, testadas pelo dbt' },
  notas: { grande: '60', texto: 'notas com gabarito, medidas campo a campo' },
  rastreador: { grande: 'JWT', texto: 'Spring Boot 4, Flyway e React 19 otimista' },
  onibus: { grande: '3.500', texto: 'ônibus do Rio ao vivo, 9 mil posições por minuto' },
}

const CARTOES = projects.flatMap((p) => [
  { chave: `${p.id}-nome`, id: p.id, field: p.field, tipo: 'nome' as const, titulo: p.name, texto: p.category },
  { chave: `${p.id}-fato`, id: p.id, field: p.field, tipo: 'fato' as const, titulo: FATOS[p.id].grande, texto: FATOS[p.id].texto },
])
const N = CARTOES.length
const PASSO = 360 / N

/**
 * Carrossel cilíndrico: os cartões ficam em volta de um cilindro 3D inclinado e a rolagem gira o
 * cilindro (mola do framer-motion por cima do progresso). Dá para arrastar também. A cada quadro,
 * cada cartão recebe --frente (1 de frente, 0 de costas) para esmaecer os que estão atrás.
 */
export default function Cilindro() {
  const secao = useRef<HTMLElement>(null)
  const anel = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: secao, offset: ['start start', 'end end'] })
  const giro = useSpring(scrollYProgress, { stiffness: 70, damping: 22, mass: 0.6 })
  const arrasto = useRef(0)

  useEffect(() => {
    const el = anel.current
    if (!el) return
    const cartoes = Array.from(el.querySelectorAll<HTMLElement>('.cilindro__cartao'))
    const aplicar = () => {
      const ang = -giro.get() * 360 * 1.25 + arrasto.current
      el.style.setProperty('--giro', `${ang}deg`)
      cartoes.forEach((c, i) => {
        const a = ((i * PASSO + ang) * Math.PI) / 180
        c.style.setProperty('--frente', Math.max(0, Math.cos(a)).toFixed(3))
      })
    }
    aplicar()
    const off = giro.on('change', aplicar)

    // arrastar gira o cilindro além da rolagem
    let x0 = 0
    let base = 0
    let ativo = false
    let moveu = false
    const desce = (e: PointerEvent) => { ativo = true; moveu = false; x0 = e.clientX; base = arrasto.current }
    const move = (e: PointerEvent) => {
      if (!ativo) return
      if (!moveu && Math.abs(e.clientX - x0) > 6) { moveu = true; el.setPointerCapture(e.pointerId) }
      if (moveu) { arrasto.current = base + (e.clientX - x0) * 0.35; aplicar() }
    }
    const sobe = () => { ativo = false }
    // um arrasto não deve abrir o link do cartão
    const clique = (e: MouseEvent) => { if (moveu) { e.preventDefault(); moveu = false } }
    el.addEventListener('click', clique, true)
    el.addEventListener('pointerdown', desce)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', sobe)
    el.addEventListener('pointercancel', sobe)
    return () => {
      off()
      el.removeEventListener('click', clique, true)
      el.removeEventListener('pointerdown', desce)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', sobe)
      el.removeEventListener('pointercancel', sobe)
    }
  }, [giro])

  return (
    <section className="cilindro" ref={secao} aria-labelledby="cilindro-title">
      <div className="cilindro__palco">
        <div className="cilindro__head grid12">
          <Titulo id="cilindro-title" className="cilindro__title" texto="Os quatro, de uma volta só" />
          <p className="cilindro__nota" data-reveal style={{ '--d': 1 } as CSSProperties}>
            Role para girar o cilindro, ou arraste. Cada projeto tem duas faces: o que é e um número de verdade.
          </p>
        </div>
        <div className="cilindro__cena" aria-hidden={false}>
          <div className="cilindro__anel" ref={anel} style={{ '--n': N } as CSSProperties}>
            {CARTOES.map((c, i) => [
              // o verso de cada cartão: só a cor, para o cilindro parecer inteiro por dentro
              <span key={`${c.chave}-verso`} className={`cilindro__verso field-${c.field}`} style={{ '--i': i, '--passo': `${PASSO}deg` } as CSSProperties} aria-hidden />,
              <a
                key={c.chave}
                href={`#p-${c.id}`}
                className={`cilindro__cartao field-${c.field} is-${c.tipo}`}
                style={{ '--i': i, '--passo': `${PASSO}deg` } as CSSProperties}
                draggable={false}
              >
                <b>{c.titulo}</b>
                <span>{c.texto}</span>
              </a>,
            ])}
          </div>
        </div>
      </div>
    </section>
  )
}
