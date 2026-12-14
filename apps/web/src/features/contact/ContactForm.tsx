import { useRef, useState, type FormEvent } from 'react'
import { contactInput, topics, type ContactSource } from '@easyfittrack/profiles/contact'
import { Icon } from '../../app/Icon'
import { api, messageFor } from '../auth/client'
import './contact.css'

export function ContactForm({ source }: { source: ContactSource }) {
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')
  const attempt = useRef<{ fields: string, id: string } | null>(null)

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const form = event.currentTarget
    const fields = Object.fromEntries(new FormData(form))
    const snapshot = JSON.stringify(fields)
    if (attempt.current?.fields !== snapshot) attempt.current = { fields: snapshot, id: crypto.randomUUID() }
    const input = contactInput.safeParse({ ...fields, source, submissionId: attempt.current.id })
    if (!input.success) {
      const key = String(input.error.issues[0]?.path[0])
      setError(key === 'email' ? 'Use a fictional email ending in .test.' :
        'Check the ' + key + ' field. Use at least two characters and five for the message.')
      form.querySelector<HTMLElement>('[name="' + key + '"]')?.focus()
      return
    }
    setBusy(true)
    setError('')
    try {
      const { csrfToken } = await (await api('auth/csrf')).json()
      await api('contact', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken },
        body: JSON.stringify(input.data),
      })
      attempt.current = null
      form.reset()
      setSent(true)
    } catch (err) {
      setError(messageFor(err))
    } finally {
      setBusy(false)
    }
  }

  return <section className="landing-section contact-section" id="contact" tabIndex={-1} aria-labelledby="contact-title">
    <div className="contact-intro">
      <span className="symbol"><Icon name="mail"/></span>
      <h2 id="contact-title">Contact us</h2>
      <p>Have a question, a problem or an idea? Tell us what you were trying to do and where you got stuck.</p>
      <p>Messages go directly to the EasyFitTrack team. Gym owners and trainers can’t see this inbox.</p>
    </div>
    <form className="contact-form" onSubmit={send} aria-label="Contact us"
      onInput={() => { setSent(false); setError('') }} autoComplete="off">
      <fieldset disabled={busy} aria-describedby="contact-note">
        <label>Name<input required name="name" minLength={2} maxLength={60} placeholder="Your demo name"/></label>
        <label>Email<input required name="email" type="email" maxLength={254} placeholder="alex@example.test"/></label>
        <label>Category<select className="contact-category" required name="category" defaultValue="">
          <option value="" disabled>Choose a topic</option>
          {topics.map(topic => <option key={topic}>{topic}</option>)}
        </select></label>
        <label>Subject<input required name="subject" minLength={2} maxLength={100} placeholder="A short summary"/></label>
        <label>Message<textarea required name="message" rows={4} minLength={5} maxLength={1500} placeholder="How can we help?"/></label>
      </fieldset>
      <p className="contact-note" id="contact-note">Use fictional details and a .test email for the demo. Keep passwords, payment details and health information private.</p>
      {error && <p role="alert">{error}</p>}
      {sent && <p role="status">Message received. It’s in the team inbox. This demo doesn’t send email.</p>}
      <button className="primary" disabled={busy}>{busy ? 'Sending…' : 'Send message'} <Icon name="arrow" size={16}/></button>
    </form>
  </section>
}
