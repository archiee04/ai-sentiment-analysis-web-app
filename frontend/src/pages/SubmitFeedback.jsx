import { useState } from 'react'
import { getErrorMessage, getFieldErrors, submitFeedback } from '../api/endpoints'
import { Button, Card, ErrorAlert, PageHeader, SuccessAlert } from '../components/ui'

const LIMITS = { name: 100, message: 2000 }
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const EMPTY_FORM = { name: '', email: '', message: '' }

// Client-side checks mirror the backend rules for instant feedback.
// The backend still validates everything: the client can be bypassed.
function validate(form) {
  const errors = {}
  if (!form.name.trim()) errors.name = 'Name is required.'
  else if (form.name.trim().length > LIMITS.name) errors.name = `Name must be at most ${LIMITS.name} characters.`
  if (!form.email.trim()) errors.email = 'Email is required.'
  else if (!EMAIL_PATTERN.test(form.email.trim())) errors.email = 'Enter a valid email address.'
  if (!form.message.trim()) errors.message = 'Message is required.'
  else if (form.message.trim().length > LIMITS.message) errors.message = `Message must be at most ${LIMITS.message} characters.`
  return errors
}

export default function SubmitFeedback({ onSubmitted }) {
  const [form, setForm] = useState(EMPTY_FORM)
  const [fieldErrors, setFieldErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  function update(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }))
    setFieldErrors((prev) => ({ ...prev, [field]: undefined }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSuccess('')
    const errors = validate(form)
    setFieldErrors(errors)
    if (Object.keys(errors).length) return

    setSubmitting(true)
    try {
      await submitFeedback({ name: form.name.trim(), email: form.email.trim(), message: form.message.trim() })
      setForm(EMPTY_FORM)
      setSuccess('Thanks! Your feedback was saved. AI sentiment analysis runs in the background and will appear in Feedback History shortly.')
      onSubmitted?.()
    } catch (err) {
      setFieldErrors(getFieldErrors(err))
      setError(getErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="max-w-2xl">
      <PageHeader title="Submit feedback" subtitle="Tell us what you think. Every submission is saved first, then analyzed by AI." />
      <Card>
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <Field label="Name" error={fieldErrors.name}>
            <input
              className={inputClass(fieldErrors.name)}
              value={form.name}
              maxLength={LIMITS.name}
              onChange={(e) => update('name', e.target.value)}
              placeholder="Jane Doe"
              autoComplete="name"
            />
          </Field>
          <Field label="Email" error={fieldErrors.email}>
            <input
              type="email"
              className={inputClass(fieldErrors.email)}
              value={form.email}
              onChange={(e) => update('email', e.target.value)}
              placeholder="jane@example.com"
              autoComplete="email"
            />
          </Field>
          <Field label="Message" error={fieldErrors.message} counter={`${form.message.length}/${LIMITS.message}`}>
            <textarea
              rows={5}
              className={inputClass(fieldErrors.message)}
              value={form.message}
              maxLength={LIMITS.message}
              onChange={(e) => update('message', e.target.value)}
              placeholder="What went well? What could be better?"
            />
          </Field>
          <ErrorAlert message={error} />
          <SuccessAlert message={success} />
          <Button type="submit" loading={submitting} className="w-full sm:w-auto">
            {submitting ? 'Submitting…' : 'Submit feedback'}
          </Button>
        </form>
      </Card>
    </div>
  )
}

function inputClass(hasError) {
  return `w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-800 shadow-sm outline-none transition placeholder:text-slate-400 focus:ring-4 ${
    hasError ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-100' : 'border-slate-200 focus:border-indigo-400 focus:ring-indigo-100'
  }`
}

function Field({ label, error, counter, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 flex justify-between text-sm font-medium text-slate-700">
        {label}
        {counter && <span className="text-xs font-normal text-slate-400">{counter}</span>}
      </span>
      {children}
      {error && <span className="mt-1 block text-xs text-rose-600">{error}</span>}
    </label>
  )
}
