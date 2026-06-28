import React from 'react'
import { Field } from '../shared/SharedUi'

export function RoleLoginForm({ role, form, loading, onBack, onChange, onSubmit }) {
  const isAdmin = role === 'admin'
  const title = isAdmin ? 'Admin Login' : 'Technician Login'

  return (
    <form className="form-card" onSubmit={onSubmit}>
      <span className="role-badge">{isAdmin ? 'Admin Access' : 'Technician Access'}</span>
      <h2>{title}</h2>
      <p>
        {isAdmin
          ? 'Manage repair requests, technician assignment, payments, and reports.'
          : 'View assigned jobs, customer details, navigation, status, and repair reports.'}
      </p>

      <Field
        label="Email Address"
        name="email"
        type="email"
        value={form.email}
        onChange={onChange}
        placeholder={isAdmin ? 'admin@example.com' : 'technician@example.com'}
        required
      />
      <Field
        label="Password"
        name="password"
        type="password"
        value={form.password}
        onChange={onChange}
        placeholder="Enter Password"
        required
      />

      <button className="role-login-submit" type="submit" disabled={loading}>
        {loading ? 'Logging in...' : title}
      </button>

      <div className="role-back-action">
        <button type="button" onClick={onBack}>
          Back
        </button>
      </div>
    </form>
  )
}
