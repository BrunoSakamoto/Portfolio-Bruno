import { useState } from 'react'
import Hero from './components/Hero'
import PipelineScene from './components/PipelineScene'
import Work from './components/Work'
import About from './components/About'
import Stack from './components/Stack'
import Numeros from './components/Numeros'
import Cilindro from './components/Cilindro'
import Experiencia from './components/Experiencia'
import Contact from './components/Contact'
import Footer from './components/Footer'
import EstiloAba from './components/EstiloAba'
import { useReveal } from './hooks/useReveal'
import { useMagnet } from './hooks/useMagnet'
import { useGenie } from './hooks/useGenie'

export default function App() {
  useReveal()
  useMagnet()
  useGenie()
  // abertura: a página aparece por uma fresta que nasce como linha fina e abre até a tela toda
  const [cortina, setCortina] = useState(true)
  return (
    <>
      {cortina && <div className="cortina" aria-hidden onAnimationEnd={() => setCortina(false)} />}
      <div className="progresso" aria-hidden />
      <EstiloAba />
      <div className="page">
        <Hero />
        <main>
          <Numeros />
          <Cilindro />
          <PipelineScene />
          <Work />
          <About />
          <Experiencia />
          <Stack />
          <Contact />
        </main>
      </div>
      <Footer />
    </>
  )
}
