import { Link } from 'react-router'
import { Icon } from '../../app/Icon'
import type { Identity } from '../auth/client'
import './landing.css'

const audiences = [
  {
    id: 'member', name: 'Member', action: 'Start training',
    heading: 'Train wherever you are',
    benefits: ['Log workouts, meals and body weight', 'Set goals for training at home or at the gym', 'Compare plans from verified gyms'],
  },
  {
    id: 'trainer', name: 'Trainer', action: 'Start coaching',
    heading: 'Find your next coaching role',
    benefits: ['Build a professional trainer profile', 'Apply for gym vacancies and follow decisions', 'Keep your own fitness history on the same account'],
  },
  {
    id: 'owner', name: 'Gym owner', action: 'Register a gym',
    heading: 'Manage each gym in one place',
    benefits: ['Set up a private gym profile and membership plans', 'Publish your listing after verification', 'Review membership requests, payments and applications'],
  },
] as const

const questions = [
  ['Can I use EasyFitTrack without joining a gym?', 'Yes. Choose home training when you set up your fitness profile. You can log workouts, meals and weight without a gym membership.'],
  ['Can I switch between member and trainer?', 'Yes. Add a trainer profile to your personal account. You can switch views and keep the same workout and nutrition history.'],
  ['When will my gym appear in search?', 'Build your gym profile and plans, then submit the gym for verification. Its approved listing can appear in the public directory.'],
  ['How do gym membership payments work?', 'Request a plan and wait for the gym to approve it. For a paid plan, pay the gym in full offline. Your membership starts after the owner confirms payment.'],
  ['What happens when a membership expires?', 'Membership access to gym services ends. Your personal workout, nutrition and weight history stays with your account.'],
] as const

export function LandingNavigation() {
  return <nav className="landing-nav" aria-label="Explore">
    <a href="#audiences">Who it’s for</a>
    <a href="#how-it-works">How it works</a>
    <Link to="/gyms">Find gyms</Link>
  </nav>
}

export function LandingPage({ user }: { user?: Identity }) {
  return <div className="landing">
    <section className="hero" aria-labelledby="landing-title">
      <h1 id="landing-title">Your fitness.<br/><span>Your way.</span></h1>
      <p>Track your training, find your next coaching role or run your gym with EasyFitTrack.</p>
      <div className="landing-actions">
        <a className="primary" href="#audiences">Get started <Icon name="arrow" size={17}/></a>
        <Link className="landing-outline" to="/gyms">Browse gyms</Link>
      </div>
    </section>

    <section id="audiences" className="landing-section" aria-labelledby="audience-title" tabIndex={-1}>
      <h2 id="audience-title">Who it’s for</h2>
      <div className="landing-grid">
        {audiences.map(role => {
          const hasView = user?.views.includes(role.id)
          const personal = user?.views.includes('member')
          const setup = role.id === 'trainer' ? 'trainer' : 'gym'
          const destination = hasView ? '/account/' + role.id : personal ?
            '/account/member?setup=' + setup : '/register?start=' + role.id
          const action = hasView ? 'Open dashboard' : personal && role.id === 'trainer' ?
            'Create trainer profile' : role.action
          return <article className="landing-card" key={role.id}>
            <div className="landing-role"><span className="symbol"><Icon name={role.id}/></span>{role.name}</div>
            <h3>{role.heading}</h3>
            <ul>{role.benefits.map(benefit => <li key={benefit}>{benefit}</li>)}</ul>
            <div className="landing-card-actions">
              {(!user || personal || hasView) && <Link to={destination} className="primary" aria-label={action + ' · ' + role.name}>
                {action} <Icon name="arrow" size={16}/>
              </Link>}
              {!user && <Link className="landing-text-link" to={'/workspaces/' + role.id} aria-label={role.name + ' sign in'}>Sign in</Link>}
            </div>
          </article>
        })}
      </div>
    </section>

    <section id="how-it-works" className="landing-section" aria-labelledby="how-title" tabIndex={-1}>
      <h2 id="how-title">How it works</h2>
      <ol className="landing-grid landing-steps">
        <li><h3>Choose where to start</h3><p>Train, coach or register a gym with a personal sign-in.</p></li>
        <li><h3>Set up your workspace</h3><p>Save your fitness goals, write a trainer profile or create a private gym draft.</p></li>
        <li><h3>Open your tools</h3><p>Start logging workouts, apply for jobs or submit your gym for verification.</p></li>
      </ol>
    </section>

    <section className="landing-section" aria-labelledby="preview-title">
      <h2 id="preview-title">See what you can do</h2>
      <div className="landing-grid">
        <article className="landing-card landing-preview">
          <h3>Log a workout</h3>
          <dl><div><dt>Goblet squat</dt><dd>3 × 10 reps</dd></div><div><dt>Plank</dt><dd>2 × 30 seconds</dd></div></dl>
        </article>
        <article className="landing-card landing-preview">
          <h3>Follow an application</h3>
          <dl><div><dt>Vacancy</dt><dd>Floor trainer</dd></div><div><dt>Status</dt><dd className="landing-state">Submitted</dd></div></dl>
        </article>
        <article className="landing-card landing-preview">
          <h3>Review a membership</h3>
          <dl><div><dt>Plan</dt><dd>30-day access</dd></div><div><dt>Status</dt><dd className="landing-state">Awaiting payment</dd></div></dl>
        </article>
      </div>
      <p className="landing-preview-caption">Illustrative examples</p>
    </section>

    <section className="landing-section landing-faq" aria-labelledby="faq-title">
      <h2 id="faq-title">Common questions</h2>
      <div>{questions.map(([question, answer]) => <details key={question}>
        <summary>{question}</summary><p>{answer}</p>
      </details>)}</div>
    </section>
    <section className="landing-close" aria-labelledby="closing-title">
      <h2 id="closing-title">Ready to get started?</h2>
      <a className="primary" href="#audiences">Choose your role <Icon name="arrow" size={17}/></a>
    </section>
  </div>
}
