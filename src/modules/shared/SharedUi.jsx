import React from 'react'

export function BrandLogo() {
  return (
    <span className="landing-logo" aria-hidden="true">
      <svg viewBox="0 0 44 44" xmlns="http://www.w3.org/2000/svg">
        <path d="M22 4 8 14v20a4 4 0 0 0 4 4h20a4 4 0 0 0 4-4V14L22 4Z" fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" />
        <rect x="17" y="14" width="10" height="20" rx="3" fill="none" stroke="#111827" strokeWidth="3" />
        <path d="M20 18h4M20 30h4" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    </span>
  )
}

export function PageHeader({ title, copy }) {
  return (
    <section className="page-header">
      <h1>{title}</h1>
      <p>{copy}</p>
    </section>
  )
}

export function DetailRow({ label, value }) {
  return (
    <div className="detail-row">
      <span>{label}</span>
      <strong>{value || 'Not provided'}</strong>
    </div>
  )
}

export function Field({ label, name, type = 'text', ...props }) {
  return (
    <div>
      <label htmlFor={name}>{label}</label>
      <input id={name} name={name} type={type} {...props} />
    </div>
  )
}

export function ContactNumberField(props) {
  return (
    <Field
      inputMode="numeric"
      maxLength="11"
      minLength="11"
      pattern="[0-9]{11}"
      placeholder="Enter Contact Number"
      {...props}
    />
  )
}

export function StatusMessage({ message }) {
  return <div className={`status-message ${message.type}`}>{message.text}</div>
}

export function TrashIcon() {
  return (
    <svg aria-hidden="true" className="trash-icon" focusable="false" viewBox="0 0 24 24">
      <path d="M9 3h6l1 2h4v2H4V5h4l1-2z" />
      <path d="M6 9h12l-1 12H7L6 9zm4 2v8h2v-8h-2zm4 0v8h2v-8h-2z" />
    </svg>
  )
}

export function EditIcon() {
  return (
    <svg aria-hidden="true" className="edit-icon" fill="none" focusable="false" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24">
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </svg>
  )
}

export function CheckIcon() {
  return (
    <svg aria-hidden="true" className="button-icon" focusable="false" viewBox="0 0 24 24">
      <path d="M9.2 16.6 4.9 12.3l1.4-1.4 2.9 2.9 8.5-8.5 1.4 1.4-9.9 9.9z" />
    </svg>
  )
}

export function ActionModal({ modal, onClose }) {
  const isSuccess = modal.type === 'success'
  const iconType = modal.type === 'session-expired'
    ? 'session-expired'
    : isSuccess ? 'success' : 'error'

  return (
    <div className="modal-backdrop" role="presentation">
      <section
        aria-labelledby="action-modal-title"
        aria-modal="true"
        className={`action-modal ${modal.type}`}
        role="dialog"
      >
        <button className="modal-close" type="button" aria-label="Close modal" onClick={onClose}>
          &times;
        </button>
        <div className="modal-icon" aria-hidden="true" data-icon={iconType} />
        <h2 id="action-modal-title">{modal.title}</h2>
        <p>{modal.text}</p>
        <button className="btn" type="button" onClick={onClose}>
          Okay
        </button>
      </section>
    </div>
  )
}

export function ForcePasswordChangeModal({ copy = 'Create a new password before continuing to your technician dashboard.', error, form, loading, onChange, onSubmit }) {
  return (
    <div className="modal-backdrop" role="presentation">
      <form
        aria-labelledby="force-password-title"
        aria-modal="true"
        className="action-modal force-password-modal"
        role="dialog"
        onSubmit={onSubmit}
      >
        <div className="modal-icon" aria-hidden="true" data-icon="session-expired" />
        <h2 id="force-password-title">Change Temporary Password</h2>
        <p>{copy}</p>
        {error && <div className="force-password-error">{error}</div>}
        <Field
          autoComplete="new-password"
          label="New Password"
          minLength="8"
          name="newPassword"
          type="password"
          value={form.newPassword}
          onChange={onChange}
          placeholder="Enter New Password"
          required
        />
        <p className="password-rules">Use at least 8 characters with uppercase, lowercase, number, and special character.</p>
        <Field
          autoComplete="new-password"
          label="Confirm Password"
          minLength="8"
          name="confirmPassword"
          type="password"
          value={form.confirmPassword}
          onChange={onChange}
          placeholder="Enter Confirm Password"
          required
        />
        <button className="btn" type="submit" disabled={loading}>
          {loading ? 'Saving...' : 'Save Password'}
        </button>
      </form>
    </div>
  )
}

export function ConfirmationModal({ modal, onCancel, onConfirm }) {
  return (
    <div className="modal-backdrop" role="presentation">
      <section
        aria-labelledby="confirmation-modal-title"
        aria-modal="true"
        className="action-modal confirm"
        role="dialog"
      >
        <button className="modal-close" type="button" aria-label="Close confirmation modal" onClick={onCancel}>
          &times;
        </button>
        <div className="modal-icon" aria-hidden="true" data-icon="confirm" />
        <h2 id="confirmation-modal-title">{modal.title}</h2>
        <p>{modal.text}</p>
        <div className="modal-actions">
          <button className="btn btn-light" type="button" onClick={onCancel}>
            No
          </button>
          <button className="btn" type="button" onClick={onConfirm}>
            Yes
          </button>
        </div>
      </section>
    </div>
  )
}
