import { useCallback, useEffect, useRef, useState } from 'react'

const PRESETS = [
  { name: 'Obsidian', color: '#08090d' },
  { name: 'Crimson', color: '#8f142b' },
  { name: 'Silver', color: '#aeb8c4' },
  { name: 'Cobalt', color: '#244c83' },
]

function colorReadout(red, green, blue) {
  const r = red / 255
  const g = green / 255
  const b = blue / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const delta = max - min
  let hue = 0

  if (delta !== 0) {
    if (max === r) hue = ((g - b) / delta) % 6
    else if (max === g) hue = (b - r) / delta + 2
    else hue = (r - g) / delta + 4
    hue = Math.round(hue * 60)
    if (hue < 0) hue += 360
  }

  const saturation = max === 0 ? 0 : delta / max
  const hex = `#${[red, green, blue]
    .map((channel) => channel.toString(16).padStart(2, '0'))
    .join('')}`

  return {
    hex,
    rgb: `${red}, ${green}, ${blue}`,
    hsv: `${hue}° / ${Math.round(saturation * 100)}% / ${Math.round(max * 100)}%`,
  }
}

function cameraErrorMessage(error) {
  if (error?.name === 'NotAllowedError' || error?.name === 'PermissionDeniedError') {
    return 'Camera permission was denied. Allow camera access in your browser settings, or choose a manual paint color.'
  }
  if (error?.name === 'NotFoundError' || error?.name === 'DevicesNotFoundError') {
    return 'No camera was found. Manual paint colors are still available.'
  }
  if (error?.name === 'NotReadableError' || error?.name === 'TrackStartError') {
    return 'The camera is already in use by another app. Close it there or choose a manual paint color.'
  }
  return 'The camera could not be started. Check browser permissions, or choose a manual paint color.'
}

function VisionLab({ onClose, onPaintChange, paintColor }) {
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const streamRef = useRef(null)
  const smoothedColor = useRef(null)
  const [cameraActive, setCameraActive] = useState(false)
  const [requesting, setRequesting] = useState(false)
  const [cameraError, setCameraError] = useState('')
  const [detectedColor, setDetectedColor] = useState(null)

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
    if (videoRef.current) videoRef.current.srcObject = null
    setCameraActive(false)
    setRequesting(false)
  }, [])

  useEffect(() => () => {
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
  }, [])

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const activateCamera = async () => {
    setCameraError('')
    setRequesting(true)

    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera access is unavailable in this browser or connection. Manual paint colors are still available.')
      setRequesting(false)
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      })
      streamRef.current = stream

      if (!videoRef.current) {
        stream.getTracks().forEach((track) => track.stop())
        streamRef.current = null
        setCameraError('The camera preview could not be initialized. Close and reopen Vision Lab to try again.')
        return
      }

      videoRef.current.srcObject = stream
      await videoRef.current.play()
      setCameraActive(true)
    } catch (error) {
      streamRef.current?.getTracks().forEach((track) => track.stop())
      streamRef.current = null
      setCameraError(cameraErrorMessage(error))
    } finally {
      setRequesting(false)
    }
  }

  useEffect(() => {
    if (!cameraActive) return undefined

    const video = videoRef.current
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d', { willReadFrequently: true })
    if (!video || !canvas || !context) {
      setCameraError('Color sampling is unavailable in this browser. Manual paint colors are still available.')
      streamRef.current?.getTracks().forEach((track) => track.stop())
      streamRef.current = null
      if (video) video.srcObject = null
      setCameraActive(false)
      return undefined
    }

    canvas.width = 24
    canvas.height = 24
    let frameId = 0
    let previousSampleTime = 0

    const sampleFrame = (time) => {
      if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && time - previousSampleTime >= 160) {
        previousSampleTime = time
        const cropSize = Math.max(12, Math.min(video.videoWidth, video.videoHeight) * 0.06)
        const sourceX = (video.videoWidth - cropSize) / 2
        const sourceY = (video.videoHeight - cropSize) / 2

        try {
          context.drawImage(video, sourceX, sourceY, cropSize, cropSize, 0, 0, canvas.width, canvas.height)
          const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data
          let red = 0
          let green = 0
          let blue = 0
          let count = 0

          for (let index = 0; index < pixels.length; index += 16) {
            red += pixels[index]
            green += pixels[index + 1]
            blue += pixels[index + 2]
            count += 1
          }

          const sampled = [red, green, blue].map((channel) => channel / count)
          const previous = smoothedColor.current
          const smoothed = previous
            ? sampled.map((channel, index) => previous[index] * 0.72 + channel * 0.28)
            : sampled
          smoothedColor.current = smoothed

          const color = colorReadout(...smoothed.map((channel) => Math.round(channel)))
          setDetectedColor(color)
          onPaintChange(color.hex)
        } catch (error) {
          console.error('Vision Lab could not sample the camera frame.', error)
          setCameraError('The camera frame could not be sampled. Stop and reactivate the camera to try again.')
          streamRef.current?.getTracks().forEach((track) => track.stop())
          streamRef.current = null
          video.srcObject = null
          setCameraActive(false)
          return
        }
      }

      frameId = window.requestAnimationFrame(sampleFrame)
    }

    frameId = window.requestAnimationFrame(sampleFrame)
    return () => window.cancelAnimationFrame(frameId)
  }, [cameraActive, onPaintChange])

  const chooseManualColor = (color) => {
    stopCamera()
    setCameraError('')
    setDetectedColor(null)
    smoothedColor.current = null
    onPaintChange(color)
  }

  return (
    <aside id="vision-lab" className="vision-lab" role="dialog" aria-modal="false" aria-labelledby="vision-lab-title">
      <div className="vision-lab__header">
        <div>
          <span className="vision-lab__index">01 / LIVE COLOR</span>
          <h2 id="vision-lab-title">Vision Lab</h2>
        </div>
        <button className="vision-lab__close" type="button" onClick={onClose} aria-label="Close Vision Lab">
          ×
        </button>
      </div>

      <p className="vision-lab__intro">Hold an object in the center reticle to sample its color onto the body.</p>

      <div className="vision-lab__preview">
        <video ref={videoRef} autoPlay muted playsInline aria-label="Live camera preview" />
        {!cameraActive && (
          <div className="vision-lab__placeholder">
            <span className="vision-lab__camera-mark" aria-hidden="true">◎</span>
            <span>Camera is off</span>
          </div>
        )}
        {cameraActive && <span className="vision-lab__reticle" aria-hidden="true" />}
        <span className={`vision-lab__live ${cameraActive ? 'vision-lab__live--active' : ''}`}>
          <i /> {cameraActive ? 'LIVE' : 'STANDBY'}
        </span>
        <canvas ref={canvasRef} className="vision-lab__sampler" aria-hidden="true" />
      </div>

      <div className="vision-lab__color">
        <span className="vision-lab__swatch" style={{ backgroundColor: paintColor }} />
        <div className="vision-lab__color-values">
          <span>{cameraActive && detectedColor ? 'DETECTED FINISH' : 'BODY FINISH'}</span>
          <strong>{cameraActive && detectedColor ? detectedColor.hex.toUpperCase() : paintColor.toUpperCase()}</strong>
          {cameraActive && detectedColor && (
            <small>RGB {detectedColor.rgb} <i>·</i> HSV {detectedColor.hsv}</small>
          )}
        </div>
      </div>

      {cameraError && <p className="vision-lab__error" role="status">{cameraError}</p>}

      <div className="vision-lab__camera-actions">
        {cameraActive ? (
          <button className="vision-lab__button vision-lab__button--quiet" type="button" onClick={stopCamera}>
            Stop camera
          </button>
        ) : (
          <button
            className="vision-lab__button"
            type="button"
            onClick={activateCamera}
            disabled={requesting}
          >
            {requesting ? 'Requesting access…' : 'Activate Vision'}
          </button>
        )}
      </div>

      <div className="vision-lab__manual">
        <div className="vision-lab__section-label">
          <span>MANUAL PAINT</span>
          <label className="vision-lab__custom">
            Custom
            <input
              aria-label="Choose a custom Roadster paint color"
              type="color"
              value={paintColor}
              onChange={(event) => chooseManualColor(event.target.value)}
            />
          </label>
        </div>
        <div className="vision-lab__presets">
          {PRESETS.map((preset) => (
            <button
              key={preset.color}
              className={paintColor.toLowerCase() === preset.color ? 'vision-lab__preset vision-lab__preset--active' : 'vision-lab__preset'}
              type="button"
              onClick={() => chooseManualColor(preset.color)}
              aria-label={`Set paint to ${preset.name}`}
              aria-pressed={paintColor.toLowerCase() === preset.color}
            >
              <span style={{ backgroundColor: preset.color }} />
              {preset.name}
            </button>
          ))}
        </div>
      </div>

      <p className="vision-lab__privacy">
        Camera stays on this device. No recording or uploads. Lighting affects sampled color.
      </p>
    </aside>
  )
}

export default VisionLab
