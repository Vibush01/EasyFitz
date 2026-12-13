import { useEffect, useState } from 'react'
import { Icon } from './Icon'

async function probe(path: string, expected: string, signal: AbortSignal) {
  const response = await fetch('/health/' + path, { signal, cache: 'no-store' })
  return response.ok && (await response.json()).status === expected ? response : undefined
}

export function Connection({ onDemo }: { onDemo: (available: boolean) => void }) {
  const [status, setStatus] = useState('Checking connection')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    let timer: number
    async function check() {
      let next = 'API offline'
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(4500)])
      try {
        if (await probe('live', 'live', signal)) {
          next = 'Database offline'
          const ready = await probe('ready', 'ready', signal)
          if (ready && !controller.signal.aborted) {
            next = 'System online'
            const available = ready.headers.get('X-Demo-Accounts')
            if (available !== null) onDemo(available === 'true')
          }
        }
      } catch {
        // Keep the failed probe's label visible while the server reconnects.
      }
      if (controller.signal.aborted) return
      setStatus(next)
      timer = window.setTimeout(check, next === 'System online' ? 20000 : 5000)
    }
    void check()
    return () => {
      controller.abort()
      clearTimeout(timer)
    }
  }, [attempt, onDemo])

  const offline = status.endsWith('offline')
  return (
    <div className="flex items-center gap-2">
      <span role="status" className="flex items-center gap-2">
        <span className={'dot ' + (offline ? 'offline' : '')} />{status}
      </span>
      {offline && <button className="retry" onClick={() => {
        setStatus('Checking connection')
        setAttempt(attempt + 1)
      }}><Icon name="refresh" size={15}/> Retry</button>}
    </div>
  )
}
