import { useEffect, useRef, useState } from 'react'

export type Estilo = 'suico' | 'terminal' | 'brutal' | 'profundidade'

export const ESTILOS: { id: Estilo; nome: string; descricao: string }[] = [
  { id: 'suico', nome: 'Suíço', descricao: 'Grade, tipografia grande e pouca decoração.' },
  { id: 'terminal', nome: 'Terminal', descricao: 'Fonte monoespaçada, fósforo azul e linhas de varredura.' },
  { id: 'brutal', nome: 'Brutal', descricao: 'Bordas grossas, sombras duras e títulos em caixa alta.' },
  { id: 'profundidade', nome: 'Profundidade', descricao: 'Vidro fosco, cantos redondos e a página tombando em 3D.' },
]

const ler = (): Estilo => (document.documentElement.dataset.estilo as Estilo) || 'suico'

/**
 * A aba presa na borda direita abre um painel com os estilos. O conteúdo da página não muda: o estilo
 * só troca o atributo data-estilo do <html>, e o CSS redesenha tudo a partir dele. A troca abre o
 * estilo novo por uma máscara que nasce como uma linha fina no meio da tela (View Transitions API).
 */
export default function EstiloAba() {
  const [aberto, setAberto] = useState(false)
  const [atual, setAtual] = useState<Estilo>(ler)
  const painel = useRef<HTMLDivElement>(null)
  const aba = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!aberto) return
    painel.current?.querySelector<HTMLButtonElement>('[aria-checked="true"]')?.focus()
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAberto(false)
        aba.current?.focus()
      }
    }
    const fora = (e: PointerEvent) => {
      const alvo = e.target as Node
      if (!painel.current?.contains(alvo) && !aba.current?.contains(alvo)) setAberto(false)
    }
    window.addEventListener('keydown', tecla)
    window.addEventListener('pointerdown', fora)
    return () => {
      window.removeEventListener('keydown', tecla)
      window.removeEventListener('pointerdown', fora)
    }
  }, [aberto])

  const aplicar = (novo: Estilo) => {
    const raiz = document.documentElement
    raiz.classList.add('trocando-tema')
    requestAnimationFrame(() => requestAnimationFrame(() => raiz.classList.remove('trocando-tema')))
    raiz.dataset.estilo = novo
    setAtual(novo)
    window.dispatchEvent(new CustomEvent('estilo', { detail: novo }))
  }

  const escolher = (novo: Estilo) => {
    if (novo === atual) return
    try { localStorage.setItem('estilo', novo) } catch { /* sem persistência */ }
    const reduzido = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const doc = document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void> } }
    if (!doc.startViewTransition) return aplicar(novo)
    const t = doc.startViewTransition(() => aplicar(novo))
    t.ready.then(() => {
      document.documentElement.animate(
        reduzido
          ? { opacity: [0, 1] }
          : { clipPath: ['inset(calc(50% - 1px) 0 calc(50% - 1px) 0)', 'inset(calc(50% - 1px) 0 calc(50% - 1px) 0)', 'inset(0 0 0 0)'], offset: [0, 0.18, 1] },
        { duration: reduzido ? 300 : 900, easing: 'cubic-bezier(0.76, 0, 0.24, 1)', pseudoElement: '::view-transition-new(root)' },
      )
    })
  }

  // setas movem a escolha dentro do grupo, como num grupo de rádio
  const navegar = (e: React.KeyboardEvent, i: number) => {
    const passo = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0
    if (!passo) return
    e.preventDefault()
    const prox = ESTILOS[(i + passo + ESTILOS.length) % ESTILOS.length]
    escolher(prox.id)
    requestAnimationFrame(() => painel.current?.querySelector<HTMLButtonElement>(`[data-id="${prox.id}"]`)?.focus())
  }

  const nomeAtual = ESTILOS.find((e) => e.id === atual)?.nome

  return (
    <div className="estilo" data-aberto={aberto}>
      <button
        ref={aba}
        type="button"
        className="estilo__aba"
        aria-expanded={aberto}
        aria-controls="estilo-painel"
        onClick={() => setAberto((v) => !v)}
      >
        <span className="estilo__aba-texto">Estilo</span>
        <span className="estilo__aba-atual">{nomeAtual}</span>
      </button>
      <div ref={painel} id="estilo-painel" className="estilo__painel" role="dialog" aria-label="Estilo visual" hidden={!aberto}>
        <p className="estilo__titulo">Mesmo conteúdo, outro jeito de ver</p>
        <div role="radiogroup" aria-label="Estilo visual" className="estilo__lista">
          {ESTILOS.map((e, i) => (
            <button
              key={e.id}
              type="button"
              role="radio"
              data-id={e.id}
              aria-checked={atual === e.id}
              tabIndex={atual === e.id ? 0 : -1}
              className="estilo__opcao"
              onClick={() => escolher(e.id)}
              onKeyDown={(k) => navegar(k, i)}
            >
              <span className={`estilo__amostra estilo__amostra--${e.id}`} aria-hidden>
                <b>Aa</b>
                <i />
              </span>
              <span className="estilo__texto">
                <b>{e.nome}</b>
                <span>{e.descricao}</span>
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
