import { useState } from 'react'
import { Link } from 'react-router'
import { Icon } from '../../app/Icon'
import type { Identity } from '../auth/client'
import { ContactForm } from '../contact/ContactForm'
import { audiences, type Audience } from './audiences'
import './landing.css'

const questions = [
  ['Can I use EasyFitTrack without joining a gym?', 'Yes. Choose home training when you set up your fitness profile. You can log workouts, meals and weight without a gym membership.'],
  ['Can I switch between member and trainer?', 'Yes. Add a trainer profile to your personal account. You can switch views and keep the same workout and nutrition history.'],
  ['When will my gym appear in search?', 'Build your gym profile and plans, then submit the gym for verification. Its approved listing can appear in the public directory.'],
  ['How do gym membership payments work?', 'Request a plan and wait for the gym to approve it. For a paid plan, pay the gym in full offline. Your membership starts after the owner confirms payment.'],
  ['What happens when a membership expires?', 'Membership access to gym services ends. Your personal workout, nutrition and weight history stays with your account.'],
] as const

type RoleProps = { role: Audience, user?: Identity }

function RoleActions({ role, user }: RoleProps) {
  const hasView = user?.views.includes(role.id)
  const personal = user?.views.includes('member')
  if (user && !personal && !hasView) return null
  const setup = role.id === 'trainer' ? 'trainer' : 'gym'
  const destination = hasView ? '/account/' + role.id : personal ?
    '/account/member?setup=' + setup : '/register?start=' + role.id
  const action = hasView ? 'Open dashboard' : personal && role.id === 'trainer' ?
    'Create trainer profile' : role.action
  return <div className="landing-card-actions">
    <Link to={destination} className="primary" aria-label={action + ' · ' + role.name}>
      {action} <Icon name="arrow" size={16}/>
    </Link>
    {!user && <Link className="landing-text-link" to={'/workspaces/' + role.id} aria-label={role.name + ' sign in'}>Sign in</Link>}
  </div>
}

function Example({ role }: { role: Audience }) {
  return <div className="landing-example">
    <span className="landing-kicker"><Icon name={role.id} size={19}/> {role.name} example</span>
    <h3>{role.example}</h3>
    <dl>{role.rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
  </div>
}

function Walkthrough() {
  const [role, setRole] = useState<Audience>(audiences[0])
  return <section className="landing-section walkthrough" aria-labelledby="how-title">
    <div>
      <h2 id="how-title">How it works</h2>
      <div className="walkthrough-options" role="group" aria-label="Preview a workspace">
        {audiences.map(item => <button key={item.id} aria-pressed={role === item}
          onClick={() => setRole(item)}>{item.name}</button>)}
      </div>
      <div aria-live="polite">
        <h3>{role.heading}</h3>
        <p>{role.intro}</p>
        <Link className="landing-text-link" to={role.path}>Read the full guide <Icon name="arrow" size={16}/></Link>
      </div>
    </div>
    <Example role={role}/>
  </section>
}

export function LandingPage({ user }: { user?: Identity }) {
  return <div className="landing">
    <section className="hero" aria-labelledby="landing-title">
      <h1 id="landing-title">Your fitness.<br/><span>Your way.</span></h1>
      <p>Track your workouts and meals, find coaching jobs or manage a gym. One account keeps your personal training and your work connected.</p>
      <div className="landing-actions">
        <a className="primary" href="#audiences">Get started <Icon name="arrow" size={17}/></a>
        <Link className="landing-outline" to="/gyms">Browse gyms</Link>
      </div>
    </section>

    <section id="audiences" className="landing-section" aria-labelledby="audience-title" tabIndex={-1}>
      <h2 id="audience-title">Who it’s for</h2>
      <p className="landing-lead">Choose what you want to do first. You can add a trainer profile or register a gym later with the same sign-in.</p>
      <div className="landing-grid">
        {audiences.map(role => <article className="landing-card" key={role.id}>
          <div className="landing-role"><span className="symbol"><Icon name={role.id}/></span>{role.name}</div>
          <h3>{role.heading}</h3>
          <ul>{role.benefits.map(benefit => <li key={benefit}>{benefit}</li>)}</ul>
          <Link className="landing-text-link role-guide" to={role.path}>Explore {role.name.toLowerCase()} features <Icon name="arrow" size={16}/></Link>
          <RoleActions role={role} user={user}/>
        </article>)}
      </div>
    </section>

    <Walkthrough/>
    <section className="landing-section" aria-labelledby="connect-title">
      <h2 id="connect-title">From gym search to first session</h2>
      <p className="landing-lead">Here’s how a membership works on both sides of the front desk.</p>
      <ol className="landing-grid landing-steps">
        <li><h3>Compare plans</h3><p>Owners submit a gym and its plans for verification. Anyone can browse approved listings by area and price before creating an account.</p></li>
        <li><h3>Request a place</h3><p>Sign in and choose a plan. The request goes to that gym’s owner. Check the decision in My memberships. A free trial starts as soon as it’s approved.</p></li>
        <li><h3>Check your start date</h3><p>For a paid plan, pay the gym directly. Once the owner records full payment, you’ll see your access dates. Log your next workout in the same history you used at home.</p></li>
      </ol>
    </section>

    <section className="landing-section landing-faq" aria-labelledby="faq-title">
      <div className="faq-intro">
        <h2 id="faq-title">Common questions</h2>
        <p>Find out how accounts, gym memberships and personal tracking work.</p>
        <a className="landing-text-link" href="#contact">Ask another question <Icon name="arrow" size={16}/></a>
      </div>
      <div className="faq-list">{questions.map(([question, answer]) => <details key={question}>
        <summary><span>{question}</span><span className="faq-toggle" aria-hidden="true"/></summary>
        <p>{answer}</p>
      </details>)}</div>
    </section>
    <ContactForm source="home"/>
  </div>
}

export function RolePage({ role, user }: RoleProps) {
  return <div className="landing">
    <Link className="back landing-text-link" to="/#audiences"><Icon name="back" size={18}/> All roles</Link>
    <section className="role-hero" aria-labelledby="role-title">
      <div>
        <span className="landing-kicker"><Icon name={role.id}/> {role.name} guide</span>
        <h1 id="role-title">{role.heading}</h1>
        <p>{role.intro}</p>
        <RoleActions role={role} user={user}/>
      </div>
      <Example role={role}/>
    </section>
    <section className="landing-section role-guide-body" aria-labelledby="steps-title">
      <div>
        <h2 id="steps-title">Getting started as a {role.name.toLowerCase()}</h2>
        <a className="landing-text-link" href="#contact">Contact us <Icon name="arrow" size={16}/></a>
      </div>
      <ol>{role.guide.map(([heading, text]) => <li key={heading}>
        <div><h3>{heading}</h3><p>{text}</p></div>
      </li>)}</ol>
    </section>
    <section className="landing-close" aria-labelledby="next-title">
      <h2 id="next-title">Explore other roles</h2>
      <div className="landing-actions">{audiences.filter(item => item !== role).map(item =>
        <Link key={item.id} className="landing-text-link" to={item.path}>{item.name} <Icon name="arrow" size={16}/></Link>)}</div>
    </section>
    <ContactForm source={role.id}/>
  </div>
}
