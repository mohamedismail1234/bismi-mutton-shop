import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Send, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react'
import { submitContactInquiry } from '../services/contactService'

const SUBJECT_OPTIONS = [
  'Fresh Mutton Availability',
  'Bulk / Festival Order Inquiry',
  'Specialty Cuts (Liver, Brain, Head, Kidney)',
  'Shop Timings & Directions',
  'Feedback / Other',
]

export default function ContactForm() {
  const [submitState, setSubmitState] = useState({ status: 'idle', message: '', inquiryId: '' })

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      name: '',
      mobile: '',
      email: '',
      subject: 'Fresh Mutton Availability',
      message: '',
    },
  })

  const onSubmit = async (data) => {
    setSubmitState({ status: 'idle', message: '', inquiryId: '' })
    try {
      const saved = await submitContactInquiry({
        name: data.name.trim(),
        mobile: data.mobile.trim(),
        email: data.email.trim(),
        subject: data.subject,
        message: data.message.trim(),
      })
      setSubmitState({
        status: 'success',
        message:
          'Thank you for reaching out! Your message has been saved securely in our system. For immediate assistance, please call or WhatsApp 8012222008.',
        inquiryId: saved.id,
      })
      reset()
    } catch {
      setSubmitState({
        status: 'error',
        message:
          'Something went wrong while sending your message. Please try again or call 8012222008 directly.',
        inquiryId: '',
      })
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      {submitState.status === 'success' && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-2xl border border-forest-600/30 bg-forest-50 p-4 text-sm text-forest-900"
        >
          <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5 text-forest-700" />
          <div>
            <p className="font-semibold">Message Received ({submitState.inquiryId})</p>
            <p className="mt-1 text-ink-700">{submitState.message}</p>
          </div>
        </div>
      )}

      {submitState.status === 'error' && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-900"
        >
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5 text-red-600" />
          <div>
            <p className="font-semibold">Unable to Submit</p>
            <p className="mt-1">{submitState.message}</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="contact-name" className="field-label">
            Customer Name <span className="text-red-600">*</span>
          </label>
          <input
            id="contact-name"
            type="text"
            placeholder="e.g. Karthik Raja"
            className={`field-input ${errors.name ? '!border-red-500' : ''}`}
            {...register('name', {
              required: 'Please enter your name.',
              minLength: { value: 2, message: 'Name must be at least 2 characters.' },
            })}
          />
          {errors.name && (
            <p className="mt-1.5 text-xs font-medium text-red-600">{errors.name.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="contact-mobile" className="field-label">
            Mobile Number <span className="text-red-600">*</span>
          </label>
          <input
            id="contact-mobile"
            type="tel"
            inputMode="numeric"
            placeholder="10-digit mobile number"
            className={`field-input ${errors.mobile ? '!border-red-500' : ''}`}
            {...register('mobile', {
              required: 'Mobile number is required.',
              pattern: {
                value: /^[6-9]\d{9}$/,
                message: 'Enter a valid 10-digit Indian mobile number.',
              },
            })}
          />
          {errors.mobile && (
            <p className="mt-1.5 text-xs font-medium text-red-600">{errors.mobile.message}</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="contact-email" className="field-label">
            Email Address <span className="text-ink-400 font-normal normal-case">(optional)</span>
          </label>
          <input
            id="contact-email"
            type="email"
            placeholder="you@example.com"
            className={`field-input ${errors.email ? '!border-red-500' : ''}`}
            {...register('email', {
              pattern: {
                value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                message: 'Enter a valid email address.',
              },
            })}
          />
          {errors.email && (
            <p className="mt-1.5 text-xs font-medium text-red-600">{errors.email.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="contact-subject" className="field-label">
            Subject <span className="text-red-600">*</span>
          </label>
          <select
            id="contact-subject"
            className="field-input"
            {...register('subject', { required: 'Please choose a subject.' })}
          >
            {SUBJECT_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="contact-message" className="field-label">
          Message <span className="text-red-600">*</span>
        </label>
        <textarea
          id="contact-message"
          rows={5}
          placeholder="Tell us what cuts you need, preferred date, or any question..."
          className={`field-input resize-y ${errors.message ? '!border-red-500' : ''}`}
          {...register('message', {
            required: 'Please write a short message.',
            minLength: { value: 10, message: 'Message should be at least 10 characters.' },
          })}
        />
        {errors.message && (
          <p className="mt-1.5 text-xs font-medium text-red-600">{errors.message.message}</p>
        )}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pt-1">
        <p className="text-xs text-ink-500">
          Fields marked <span className="text-red-600">*</span> are required.
        </p>
        <button type="submit" disabled={isSubmitting} className="btn-primary !px-8 !py-3.5">
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Sending Message...
            </>
          ) : (
            <>
              <Send className="h-4 w-4 text-gold-400" />
              Send Message
            </>
          )}
        </button>
      </div>
    </form>
  )
}
