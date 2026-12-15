import { useState } from 'react'
import type { Weight } from '@easyfittrack/profiles/nutrition'
import type { Session } from '../auth/client'
import { useLogEditor } from '../dashboard/useLogEditor'
import { Loading, useResource } from '../gyms/resources'
import { indiaMinute, LogForm } from './LogForm'
import './nutrition.css'

const measured = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' })
const short = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short' })

function Chart({ rows }: { rows: Weight[] }) {
  const [selected, setSelected] = useState<string>()
  const current = rows.find(r => r.id === selected) ?? rows[0]!
  const oldest = rows.at(-1)!
  const first = Date.parse(oldest.measuredAt)
  const last = Date.parse(rows[0]!.measuredAt)
  const min = Math.min(...rows.map(row => row.kg))
  const max = Math.max(...rows.map(row => row.kg))
  const points = rows.map(row => ({
    ...row,
    x: last === first ? 294 : 84 + 424 * (Date.parse(row.measuredAt) - first) / (last - first),
    y: min === max ? 84 : 150 - 132 * (row.kg - min) / (max - min),
  }))
  return <>
    <div className="weight-chart">
      <div className="log-line" aria-live="polite">
        <strong>{current.kg} kg</strong><small>{measured.format(new Date(current.measuredAt))} IST</small>
      </div>
      <svg viewBox="0 0 520 168" role="img" aria-label="Weight over time in kilograms. Exact measurements in the table below.">
        {[18, 84, 150].map(y => <line key={y} x1="76" x2="520" y1={y} y2={y} stroke="var(--line)" strokeDasharray="5 5"/>)}
        <g fill="var(--subtle)" fontSize="19" textAnchor="end">
          <text x="65" y={min === max ? 90 : 24}>{max}</text>
          {min !== max && <text x="65" y="156">{min}</text>}
        </g>
        <polyline points={points.map(p => p.x + ',' + p.y).join(' ')} stroke="var(--accent)" strokeWidth="3" fill="none"/>
        {points.map(p => <circle key={p.id} cx={p.x} cy={p.y} r={p.id === current.id ? 8 : 5}
          fill={p.id === current.id ? 'var(--accent)' : 'var(--page)'} stroke="var(--accent)" strokeWidth="3"
          onClick={() => setSelected(p.id)}><title>{p.kg} kg · {measured.format(new Date(p.measuredAt))} IST</title></circle>)}
      </svg>
      <div className="log-line"><small>{short.format(first)}</small>
        {last !== first && <small>{short.format(last)}</small>}</div>
    </div>
    <table>
      <caption>Measurement history · Select a date to highlight it</caption>
      <thead><tr><th scope="col">Date and time (IST)</th><th scope="col">Weight</th></tr></thead>
      <tbody>{rows.map(row => <tr key={row.id}>
        <td><button aria-pressed={current.id === row.id} onClick={() => setSelected(row.id)}>
          {measured.format(new Date(row.measuredAt))}
        </button></td>
        <td>{row.kg} kg</td>
      </tr>)}</tbody>
    </table>
  </>
}

export function Progress({ user }: { user: Session }) {
  const [version, setVersion] = useState(0)
  const [editing, setEditing] = useLogEditor()
  const [saved, setSaved] = useState(false)
  const [pages, setPages] = useState<string[]>([])
  const cursor = pages.at(-1)
  const path = 'me/weights?limit=20' + (cursor ? '&cursor=' + cursor : '')
  const { value, error } = useResource<{ items: Weight[], nextCursor: string | null }>(path, user, version)
  function close(done = false) {
    if (done) { setPages([]); setVersion(v => v + 1) }
    setSaved(done)
    setEditing(false)
  }
  return <section className="profile-card tracking">
    <span className="eyebrow">Personal progress</span>
    {editing ? <LogForm path="me/weights" user={user} close={close} submit="Save weight"
      payload={data => ({ kg: Number(data.get('kg')), measuredAt: data.get('when') + ':00+05:30' })}>
      <h2>Log weight</h2>
      <label>Weight (kg)<input autoFocus type="number" name="kg" step="any" min="0" required/></label>
      <label>Measured at (IST)<input name="when" type="datetime-local" max={indiaMinute()} defaultValue={indiaMinute()} required/></label>
    </LogForm> : <>
      <div className="log-line"><h2>Weight history</h2><button className="primary" onClick={() => setEditing(true)}>+ Log weight</button></div>
      {saved && !cursor && <p role="status">Weight saved</p>}
      {!value ? <Loading error={error} retry={() => setVersion(v => v + 1)}/> :
        value.items.length ? <Chart rows={value.items}/> : <p>Add your first measurement to start a private weight chart.</p>}
      <div className="log-line">
        {cursor && <button className="retry" onClick={() => setPages(pages.slice(0, -1))}>← Newer</button>}
        {value?.nextCursor && <button className="retry" onClick={() => setPages([...pages, value.nextCursor!])}>Older →</button>}
      </div>
    </>}
  </section>
}
