import { useRef, useState, type FormEvent } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router'
import type { Fitness } from '@easyfittrack/profiles'
import { Icon } from '../../app/Icon'
import type { Session } from '../auth/client'
import { Loading, price, useResource } from './resources'
import './directory.css'

type Result = { id: string, name: string, area: string, startingPricePaise: number }

function Preference({ user, apply }: { user: Session, apply: (area: string) => void }) {
  const [version, setVersion] = useState(0)
  const { value, error } = useResource<Fitness | null>('me/profile', user, version)
  if (error) return <Loading error={error} retry={() => setVersion(version + 1)}/>
  if (value?.gymIntent !== 'Find a gym' || !value.area) return null
  const area = value.area
  return <div className="preference">
    <span>Saved preference <strong>{area} · {value.radiusKm} km</strong></span>
    <button onClick={() => apply(area)}>Use saved area</button>
    <Link to="/account/member?setup=preferences">Edit preference</Link>
    <p>Search uses the area only. Distances aren’t measured in this demo.</p>
  </div>
}

export function Directory({ user }: { user?: Session }) {
  const [params, setParams] = useSearchParams()
  const { key } = useLocation()
  const [version, setVersion] = useState(0)
  const area = useRef<HTMLInputElement>(null)
  const filters = new URLSearchParams()
  for (const field of ['name', 'area', 'maxPricePaise']) {
    for (const value of params.getAll(field)) filters.append(field, value)
  }
  const search = filters.size ? '?' + filters : ''
  const { value: gyms, error } = useResource<Result[]>('gyms' + search, undefined, version, true)
  const ceiling = filters.get('maxPricePaise')

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const next = new URLSearchParams()
    for (const field of ['name', 'area']) {
      const text = String(data.get(field)).trim()
      if (text) next.set(field, text)
    }
    const amount = data.get('amount')
    if (amount) next.set('maxPricePaise', String(Math.round(Number(amount) * 100)))
    if (next.toString() === filters.toString()) setVersion(v => v + 1)
    else setParams(next)
  }

  function applyArea(saved: string) {
    if (!area.current) return
    area.current.value = saved
    area.current.form?.requestSubmit()
  }

  return <section className="account-page directory">
    <Link className="back" to="/"><Icon name="back" size={18}/> All workspaces</Link>
    <h1>Find a <span>gym</span></h1>
    <p>Compare verified gyms and their membership plans.</p>
    {user?.views.includes('member') && <Preference key={user.id} user={user} apply={applyArea}/>}
    <form key={key} className="auth-form filters" role="search" onSubmit={submit}>
      <label>Gym name<input name="name" maxLength={80} placeholder="Any gym" defaultValue={filters.get('name') ?? ''}/></label>
      <label>Area<input ref={area} name="area" maxLength={80} placeholder="Any area" defaultValue={filters.get('area') ?? ''}/></label>
      <label>Max plan price (₹)<input name="amount" inputMode="decimal" type="number" min="0" max="1000000"
        step="0.01" placeholder="No limit" defaultValue={ceiling && /^\d{1,9}$/.test(ceiling) ? Number(ceiling) / 100 : ''}/></label>
      <button className="primary"><Icon name="search" size={19}/> Search</button>
    </form>
    <div className="result-line">
      <h2 aria-live="polite">{gyms ? gyms.length + (gyms.length === 1 ? ' gym' : ' gyms') : 'Results'}</h2>
      <button onClick={() => setParams({})}>Clear filters</button>
    </div>
    {!gyms && <Loading error={error} retry={() => setVersion(v => v + 1)}/>}
    {gyms?.length === 0 && <p>No verified gyms found. Try another area or clear the filters.</p>}
    <div className="gym-results">
      {gyms?.map(gym => <Link key={gym.id} to={'/gyms/' + gym.id} state={{ search }} className="gym-result">
        <span className="verified"><Icon name="admin" size={17}/> Verified</span>
        <h3>{gym.name}</h3>
        <p><Icon name="pin" size={17}/>{gym.area}</p>
        <div className="offer">
          <span>Starting price<strong>{price(gym.startingPricePaise)}</strong></span>
          <span>View plans <Icon name="arrow" size={17}/></span>
        </div>
      </Link>)}
    </div>
  </section>
}
