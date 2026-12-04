import { useState } from 'react'
import { useAuth } from '../context/AuthContext.jsx'

const SPACES = [
  'Study Room A',
  'Study Room B',
  'Group Study Room',
  'Quiet Reading Area',
  'Computer Lab',
  'Meeting Room',
]

const OPENING = '08:00'
const CLOSING = '20:00'

// today as YYYY-MM-DD in the user's local time (toISOString would use UTC)
function todayString() {
  const d = new Date()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${month}-${day}`
}

const EMPTY_FORM = { space: '', date: '', startTime: '', endTime: '' }

export default function SpaceBookingPage() {
  const { user } = useAuth()
  const [form, setForm] = useState(EMPTY_FORM)
  const [error, setError] = useState(null)
  const [confirmed, setConfirmed] = useState(null)

  function handleChange(e) {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  function validate() {
    if (!form.space) return 'Please choose a space.'
    if (!form.date) return 'Please choose a date.'
    if (form.date < todayString()) return 'The date cannot be in the past.'
    if (!form.startTime || !form.endTime) {
      return 'Please choose a start and end time.'
    }
    if (form.startTime < OPENING || form.endTime > CLOSING) {
      return `Bookings must be between ${OPENING} and ${CLOSING}.`
    }
    if (form.endTime <= form.startTime) {
      return 'The end time must be after the start time.'
    }
    return null
  }

  function handleSubmit(e) {
    e.preventDefault()
    const problem = validate()
    if (problem) {
      setError(problem)
      return
    }
    setError(null)
    setConfirmed(form)
  }

  function handleReset() {
    setForm(EMPTY_FORM)
    setConfirmed(null)
    setError(null)
  }

  if (confirmed) {
    return (
      <main className="page page--narrow">
        <h1>Booking request ready</h1>
        <section className="confirmation" aria-live="polite">
          <dl>
            <div>
              <dt>Space</dt>
              <dd>{confirmed.space}</dd>
            </div>
            <div>
              <dt>Date</dt>
              <dd>{confirmed.date}</dd>
            </div>
            <div>
              <dt>Time</dt>
              <dd>
                {confirmed.startTime} – {confirmed.endTime}
              </dd>
            </div>
            <div>
              <dt>Booked by</dt>
              <dd>{user?.email}</dd>
            </div>
          </dl>
          <p className="confirmation__note">
            This is a preview. Bookings are not saved to the server yet.
          </p>
          <button type="button" className="btn" onClick={handleReset}>
            Make another booking
          </button>
        </section>
      </main>
    )
  }

  return (
    <main className="page page--narrow">
      <h1>Book a space</h1>

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <label>
          Space
          <select name="space" value={form.space} onChange={handleChange}>
            <option value="">Select a space…</option>
            {SPACES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>

        <label>
          Date
          <input
            type="date"
            name="date"
            value={form.date}
            min={todayString()}
            onChange={handleChange}
          />
        </label>

        <div className="form-row">
          <label>
            Start time
            <input
              type="time"
              name="startTime"
              value={form.startTime}
              min={OPENING}
              max={CLOSING}
              onChange={handleChange}
            />
          </label>

          <label>
            End time
            <input
              type="time"
              name="endTime"
              value={form.endTime}
              min={OPENING}
              max={CLOSING}
              onChange={handleChange}
            />
          </label>
        </div>

        {error && (
          <p className="status status--error" role="alert">
            {error}
          </p>
        )}

        <button type="submit" className="btn">
          Request booking
        </button>
      </form>
    </main>
  )
}