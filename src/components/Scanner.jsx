import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { t } from '../i18n'
import { ICON } from './ui'

// Camera scanner: uses the browser BarcodeDetector where available (Chrome on Android),
// otherwise falls back to a demo scan (a random code from demoCodes) so the flow still works on a laptop.
export default function Scanner({ onResult, onClose, demoCodes }) {
  const video = useRef(null)
  const [mode, setMode] = useState('starting')
  const cb = useRef(onResult)
  cb.current = onResult

  useEffect(() => {
    let stream, raf, stopped = false
    const demo = () => {
      setMode('demo')
      const tm = setTimeout(() => !stopped && cb.current(demoCodes[Math.floor(Math.random() * demoCodes.length)]), 1600)
      return () => clearTimeout(tm)
    }
    let cleanupDemo
    ;(async () => {
      if (!('BarcodeDetector' in window) || !navigator.mediaDevices?.getUserMedia) { cleanupDemo = demo(); return }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
        if (stopped) return stream.getTracks().forEach((tr) => tr.stop())
        video.current.srcObject = stream
        await video.current.play()
        setMode('camera')
        const detector = new window.BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'code_128'] })
        const tick = async () => {
          if (stopped) return
          try {
            const codes = await detector.detect(video.current)
            if (codes[0]) return cb.current(codes[0].rawValue)
          } catch {}
          raf = requestAnimationFrame(tick)
        }
        tick()
      } catch {
        cleanupDemo = demo()
      }
    })()
    return () => {
      stopped = true
      cancelAnimationFrame(raf)
      stream?.getTracks().forEach((tr) => tr.stop())
      cleanupDemo?.()
    }
  }, [])

  return (
    <div className="scanner" role="dialog" aria-label={t('scan.dialog')}>
      <video ref={video} playsInline muted className={mode === 'camera' ? '' : 'hidden'} />
      <div className="scanner-frame"><span className="scan-line" /></div>
      <div className="scanner-text">
        {mode === 'camera' ? t('scan.camera') : mode === 'demo' ? t('scan.demo') : t('scan.starting')}
      </div>
      <button className="icon-btn scanner-close" onClick={onClose} aria-label={t('scan.close')}><X {...ICON} size={20} /></button>
    </div>
  )
}
