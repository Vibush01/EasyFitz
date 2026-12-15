import { useState } from 'react'
import { categories, nutrients, portion, type Day, type Food, type Nutrition as Values, type Targets, type Unit } from '@easyfittrack/profiles/nutrition'
import type { Session } from '../auth/client'
import { useLogEditor } from '../dashboard/useLogEditor'
import { Loading, useResource } from '../gyms/resources'
import { indiaMinute, LogForm, type EditorProps } from './LogForm'
import './nutrition.css'

const names = { calories: 'Calories', protein: 'Protein', carbs: 'Carbs', fat: 'Fat' }
const number = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 })
const time = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit' })
function display(value: number | null) {
  return value === null ? 'Unknown' : number.format(value)
}

function TargetsForm({ targets, ...props }: EditorProps & { targets: Targets | null }) {
  return <LogForm {...props} path="me/nutrition/targets" submit="Save targets"
    payload={data => Object.fromEntries(nutrients.map(key => [key, Number(data.get(key))]))}>
    <h2>Daily targets</h2>
    <p>Choose your own targets. These apply to every day, including past days.</p>
    <div className="log-fields">{nutrients.map(key => <label key={key}>
      {names[key]} ({key === 'calories' ? 'kcal' : 'g'})
      <input autoFocus={key === nutrients[0]} type="number" name={key} min="0" step="any" required defaultValue={targets?.[key]}/>
    </label>)}</div>
  </LogForm>
}

function Source({ food }: { food: Food }) {
  return <a href={food.url} target="_blank" rel="noreferrer">{food.source} ↗</a>
}

function Macros({ values }: { values: Values }) {
  return <small>{nutrients.slice(1).map(key =>
    names[key] + ' ' + display(values[key]) + (values[key] === null ? '' : ' g')).join(' · ')}</small>
}

function MealForm({ date, ...props }: EditorProps & { date: string }) {
  const [version, setVersion] = useState(0)
  const { value: foods, error } = useResource<Food[]>('foods', props.user, version, true)
  const [search, setSearch] = useState('')
  const [food, setFood] = useState<Food>()
  const [unit, setUnit] = useState<Unit>('serving')
  const [qty, setQty] = useState('1')
  const matches = foods?.filter(f => f.name.toLowerCase().includes(search.trim().toLowerCase()))
  if (!food) return <div className="profile-form">
    <div className="log-line"><h2>Add food</h2><button className="retry" onClick={() => props.close()}>Cancel</button></div>
    <label>Search foods<input autoFocus type="search" placeholder="Try lentils or rice" value={search} onChange={e => setSearch(e.target.value)}/></label>
    {!matches ? <Loading error={error} retry={() => setVersion(v => v + 1)}/> :
      matches.length === 0 ? <p>No matching food. Try another name.</p> :
        <div className="food-picker">{matches.map(item =>
          <button key={item.id} onClick={() => setFood(item)}>
            {item.name}<small>{item.category} · {display(item.per100g.calories)} kcal per 100 g</small>
          </button>)}</div>}
  </div>
  const preview = portion(food, Number(qty), unit)
  const now = indiaMinute()
  return <LogForm {...props} path="me/meals" submit="Save food" payload={data => ({
    foodId: food.id, quantity: Number(qty), unit, category: data.get('category'),
    eatenAt: date + 'T' + data.get('time') + ':00+05:30',
  })}>
    <h2>{food.name}</h2>
    <small>{food.category} · <Source food={food}/></small>
    <p>One serving is {food.serving} ({food.servingGrams} g).</p>
    <div className="log-fields">
      <label>Quantity<input autoFocus type="number" min="0" step="any" required value={qty} onChange={e => setQty(e.target.value)}/></label>
      <label>Unit<select value={unit} onChange={e => setUnit(e.target.value as Unit)}>
        {food.units.map(u => <option key={u} value={u}>{u === 'serving' ? 'Servings' : u}</option>)}
      </select></label>
      <label>Meal<select name="category">{categories.map(c => <option key={c}>{c}</option>)}</select></label>
      <label>Time (IST)<input type="time" name="time" required defaultValue={now.slice(11)}/></label>
    </div>
    <div className="portion" aria-live="polite">
      <small>{date} · Selected portion</small>
      {preview && Number(qty) > 0 ? <><strong>{display(preview.calories)} kcal</strong><Macros values={preview}/></> :
        <p>Enter a quantity greater than zero.</p>}
    </div>
  </LogForm>
}

function Summary({ data }: { data: Day }) {
  return <div className="nutrient-grid">{nutrients.map(key => {
    const amount = data.totals[key]
    const target = data.targets?.[key]
    return <div key={key}>
      <small>{names[key]}</small>
      <strong>{display(amount)}</strong>
      <small>{target !== undefined && 'of ' + display(target) + ' '}{key === 'calories' ? 'kcal' : 'g'}</small>
      {target !== undefined && target > 0 && amount !== null &&
        <div aria-hidden="true" className="meter"><span style={{ width: Math.min(100, amount / target * 100) + '%' }}/></div>}
    </div>
  })}</div>
}

export function Nutrition({ user }: { user: Session }) {
  const today = indiaMinute().slice(0, 10)
  const [date, setDate] = useState(today)
  const [version, setVersion] = useState(0)
  const [addingFood, setAddingFood] = useLogEditor()
  const [editingTargets, setEditingTargets] = useState(false)
  const [notice, setNotice] = useState('')
  const { value, error } = useResource<Day>('me/nutrition?date=' + date, user, version)
  function close(saved?: boolean) {
    if (saved) {
      setVersion(v => v + 1)
      setNotice(addingFood ? 'Food saved' : 'Targets saved')
    }
    if (addingFood) setAddingFood(false)
    setEditingTargets(false)
  }
  return <section className="profile-card tracking">
    <span className="eyebrow">Personal nutrition</span>
    {addingFood ? <MealForm user={user} close={close} date={date}/> :
      editingTargets && value ? <TargetsForm user={user} close={close} targets={value.targets}/> : <>
        <div className="log-line profile-form">
          <h2>Daily summary</h2>
          <label><span className="sr-only">Log date (IST)</span><input type="date" max={today} value={date}
            onChange={e => { if (e.target.value && e.target.validity.valid) { setDate(e.target.value); setNotice('') } }}/></label>
        </div>
        {notice && <p role="status">{notice}</p>}
        {!value ? <Loading error={error} retry={() => setVersion(v => v + 1)}/> : <>
          <Summary data={value}/>
          <div className="log-line">
            <small>Day starts at midnight IST</small>
            <button className="retry" onClick={() => setEditingTargets(true)}>{value.targets ? 'Edit targets' : 'Set targets'}</button>
          </div>
          <div className="log-line log-heading"><h3>Food log</h3>
            <button className="primary" onClick={() => setAddingFood(true)}>+ Add food</button>
          </div>
          {!value.entries.length && <p>No food logged for this day. Choose a food to see serving sizes and nutrients.</p>}
          {value.entries.map(entry => <article className="meal" key={entry.id}>
            <small>{entry.category} · {time.format(new Date(entry.eatenAt))} IST</small>
            <div className="log-line"><h4>{entry.food.name}</h4><b>{display(entry.values.calories)} kcal</b></div>
            <small>{entry.quantity} {entry.unit === 'serving' ? '× ' + entry.food.serving : entry.unit}</small>
            <Macros values={entry.values}/>
            <small><Source food={entry.food}/></small>
          </article>)}
        </>}
      </>}
  </section>
}
