import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react'
import './App.css'
import VisionLab from './features/vision/VisionLab.jsx'

const RoadsterCanvas = lazy(() => import('./components/RoadsterCanvas.jsx'))
const MODEL_SOURCE =
  'https://sketchfab.com/3d-models/tesla-roadster-2020-1fbf29e297bd4a17ac39a00a378441d8'
const ARRIVAL_DURATION = 7400

function useReducedMotionPreference() {
  const [reducedMotion, setReducedMotion] = useState(() =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const updatePreference = () => setReducedMotion(preference.matches)
    preference.addEventListener('change', updatePreference)
    return () => preference.removeEventListener('change', updatePreference)
  }, [])

  return reducedMotion
}

function ArrowIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none">
      <path d="M3.5 10h12m-5-5 5 5-5 5" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  )
}

function App() {
  const reducedMotion = useReducedMotionPreference()
  const [introState, setIntroState] = useState('loading')
  const [modelError, setModelError] = useState('')
  const [activeTab, setActiveTab] = useState('arrival')
  const [sequenceKey, setSequenceKey] = useState(0)
  const [resetSignal, setResetSignal] = useState(0)
  const [paintColor, setPaintColor] = useState('#08090d')
  const [visionOpen, setVisionOpen] = useState(false)
  const introTimedOut = useRef(false)
  const revealed = introState === 'complete' || introState === 'error' || reducedMotion
  const closeVisionLab = useCallback(() => setVisionOpen(false), [])

  const handleModelLoaded = useCallback(() => {
    if (introTimedOut.current) {
      setModelError('')
      setIntroState('complete')
      return
    }

    setIntroState(reducedMotion ? 'complete' : 'playing')
  }, [reducedMotion])

  const handleModelError = useCallback((message) => {
    setModelError(message)
    setIntroState('error')
  }, [])

  useEffect(() => {
    if (introState !== 'loading') return undefined

    const timeout = window.setTimeout(() => {
      introTimedOut.current = true
      setModelError('The Roadster is taking longer than expected. You can still explore the concept.')
      setIntroState('error')
    }, 18000)

    return () => window.clearTimeout(timeout)
  }, [introState])

  useEffect(() => {
    if (introState !== 'playing') return undefined
    if (reducedMotion) {
      // Respect a motion preference changed while the arrival is in progress.
      // oxlint-disable-next-line react/set-state-in-effect
      setIntroState('complete')
      return undefined
    }

    const timeout = window.setTimeout(() => setIntroState('complete'), ARRIVAL_DURATION)
    return () => window.clearTimeout(timeout)
  }, [introState, reducedMotion, sequenceKey])

  const replayArrival = () => {
    setSequenceKey((key) => key + 1)
    setIntroState('playing')
  }

  return (
    <div className={`experience ${revealed ? 'experience--revealed' : ''}`}>
      <a className="skip-link" href="#main-content">Skip to content</a>

      <div className="void-backdrop" aria-hidden="true">
        <div className="void-backdrop__horizon" />
        <div className="void-backdrop__glow" />
      </div>

      <Suspense fallback={null}>
        <RoadsterCanvas
          introPlaying={introState === 'playing' && !reducedMotion}
          introComplete={revealed}
          sequenceKey={sequenceKey}
          resetSignal={resetSignal}
          paintColor={paintColor}
          visionOpen={visionOpen}
          onLoaded={handleModelLoaded}
          onError={handleModelError}
        />
      </Suspense>

      {introState === 'loading' && (
        <div className="loading-state" role="status" aria-live="polite">
          <span className="loading-state__light" />
          <span>Preparing the arrival</span>
          <span className="loading-state__index">ROADSTER / 01</span>
        </div>
      )}

      {introState === 'playing' && !reducedMotion && (
        <>
          <div className="arrival-streaks" aria-hidden="true">
            <i />
            <i />
            <i />
          </div>
          <button className="intro-skip" type="button" onClick={() => setIntroState('complete')}>
            Skip arrival <span aria-hidden="true">↗</span>
          </button>
        </>
      )}

      <div className="arrival-progress" aria-hidden="true">
        <span
          key={sequenceKey}
          className={
            introState === 'playing'
              ? 'arrival-progress__fill arrival-progress__fill--active'
              : revealed
                ? 'arrival-progress__fill arrival-progress__fill--complete'
                : 'arrival-progress__fill'
          }
        />
      </div>

      <header className="hero-header">
        <a className="wordmark" href="#arrival" aria-label="Roadster concept, home">
          <span className="wordmark__symbol" aria-hidden="true">R</span>
          <span>ROADSTER <i> / </i> CONCEPT</span>
        </a>

        <nav className="glass-tabs" aria-label="Hero navigation">
          <a
            aria-current={activeTab === 'arrival' ? 'page' : undefined}
            className={activeTab === 'arrival' ? 'glass-tab glass-tab--active' : 'glass-tab'}
            href="#arrival"
            onClick={() => setActiveTab('arrival')}
          >
            <span>01</span> Arrival
          </a>
          <a
            aria-current={activeTab === 'roadster' ? 'page' : undefined}
            className={activeTab === 'roadster' ? 'glass-tab glass-tab--active' : 'glass-tab'}
            href="#roadster"
            onClick={() => setActiveTab('roadster')}
          >
            <span>02</span> Roadster
          </a>
          <a className="glass-tab glass-tab--source" href={MODEL_SOURCE} target="_blank" rel="noreferrer">
            Source <ArrowIcon />
          </a>
          <button
            aria-controls={visionOpen ? 'vision-lab' : undefined}
            aria-expanded={visionOpen}
            className={visionOpen ? 'glass-tab glass-tab--vision glass-tab--active' : 'glass-tab glass-tab--vision'}
            onClick={() => setVisionOpen((open) => !open)}
            type="button"
          >
            Vision
          </button>
        </nav>

        <span className="header-note">Independent concept <i>·</i> 2026</span>
      </header>

      {visionOpen && (
        <VisionLab
          onClose={closeVisionLab}
          onPaintChange={setPaintColor}
          paintColor={paintColor}
        />
      )}

      <main id="main-content">
        <section className="hero-section" id="arrival" aria-labelledby="hero-title">
          <span className="roadster-anchor" id="roadster" aria-hidden="true" />

          <div className="hero-overline">
            <span>ROADSTER <i> / </i> 2020</span>
            <span>OBSIDIAN <i> / </i> HIGHWAY RUN</span>
          </div>

          <div className="hero-copy">
            <p className="hero-eyebrow">
              <span /> {introState === 'playing' ? 'Highway approach' : 'Independent concept'}
            </p>
            <h1 id="hero-title">THE FUTURE<br />DOESN&apos;T WAIT.</h1>
            {revealed && (
              <button className="replay-button" type="button" onClick={replayArrival}>
                <span aria-hidden="true">↺</span> Replay arrival
              </button>
            )}
          </div>

          <div className="hero-readout" aria-live="polite">
            <span className={`readout-indicator ${introState === 'playing' ? 'readout-indicator--moving' : ''}`} />
            <span>
              {introState === 'playing'
                ? 'HIGHWAY / RUN'
                : introState === 'loading'
                  ? 'SCENE INITIALIZING'
                  : modelError
                    ? 'ARRIVAL UNAVAILABLE'
                    : 'PARKED / READY'}
            </span>
          </div>

          {revealed && !modelError && (
            <div className="hero-control-hint" aria-hidden="true">
              DRAG TO ROTATE <span>↔</span>
            </div>
          )}

          {modelError && <p className="model-error" role="status">{modelError}</p>}

          <div className="hero-bottomline">
            <span>UNOFFICIAL DIGITAL CONCEPT · NOT AFFILIATED WITH TESLA, INC.</span>
            <div className="hero-bottomline__actions">
              {revealed && (
                <button
                  aria-label="Reset Roadster view"
                  className="reset-view"
                  onClick={() => setResetSignal((signal) => signal + 1)}
                  type="button"
                >
                  Reset view <span aria-hidden="true">↗</span>
                </button>
              )}
              <a href={MODEL_SOURCE} target="_blank" rel="noreferrer">
                Model by metarex.4d · CC BY 4.0 <ArrowIcon />
              </a>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}

export default App
