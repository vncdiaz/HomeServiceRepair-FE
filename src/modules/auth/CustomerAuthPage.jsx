import React from 'react'
import { ActionModal, ContactNumberField, Field, ForcePasswordChangeModal } from '../shared/SharedUi'
import { AuthIntro } from './AuthIntro'

export function CustomerAuthPage({
  actionModal,
  forgotForm,
  forcePasswordError,
  forcePasswordForm,
  loading,
  loginForm,
  otpCode,
  pendingVerification,
  registerForm,
  resetForm,
  showForcePasswordChange,
  view,
  onCloseActionModal,
  onForcePasswordChange,
  onForcePasswordSubmit,
  onForgotChange,
  onForgotPassword,
  onLogin,
  onLoginChange,
  onOtpCodeChange,
  onRegister,
  onRegisterChange,
  onResetChange,
  onResetOtpContinue,
  onResetPassword,
  onSetView,
  onVerifyOtp,
}) {
  const pageClassName = view === 'reset-otp' || view === 'reset-password'
    ? 'login-page customer-login-page reset-password-page'
    : 'login-page customer-login-page'

  return (
    <main className={pageClassName}>
      <AuthIntro view={view} />

      <section className="right-panel">
        {view === 'login' && (
          <form className="form-card" onSubmit={onLogin}>
            <h2>Login</h2>
            <p>Enter your account details to continue.</p>

            <Field
              label="Email Address"
              name="email"
              type="email"
              value={loginForm.email}
              onChange={onLoginChange}
              placeholder="Enter Email Address"
              required
            />
            <Field
              label="Password"
              name="password"
              type="password"
              value={loginForm.password}
              onChange={onLoginChange}
              placeholder="Enter Password"
              required
            />

            <div className="options">
              <button className="link-button" type="button" onClick={() => onSetView('forgot')}>
                Forgot password?
              </button>
            </div>

            <button type="submit" disabled={loading}>
              {loading ? 'Logging in...' : 'Login'}
            </button>

            <div className="secondary-link">
              No account yet?{' '}
              <button type="button" onClick={() => onSetView('register')}>
                Create customer account
              </button>
            </div>
          </form>
        )}

        {view === 'forgot' && (
          <form className="form-card forgot-card" onSubmit={onForgotPassword}>
            <h2>Forgot Password</h2>
            <p>Enter your customer email address and we will send a reset OTP.</p>

            <Field
              label="Email Address"
              name="email"
              type="email"
              value={forgotForm.email}
              onChange={onForgotChange}
              placeholder="Enter Email Address"
              required
            />

            <button type="submit" disabled={loading}>
              {loading ? 'Sending OTP...' : 'Send OTP'}
            </button>

            <div className="secondary-link">
              Remember your password?{' '}
              <button type="button" onClick={() => onSetView('login')}>
                Back to login
              </button>
            </div>
          </form>
        )}

        {view === 'reset-otp' && (
          <form className="form-card reset-card" onSubmit={onResetOtpContinue}>
            <span className="role-badge">Input OTP</span>
            <h2>Reset Password</h2>
            <p>Input the 6-digit OTP sent to your email.</p>

            <Field
              autoComplete="one-time-code"
              inputMode="numeric"
              label="OTP Code"
              maxLength="6"
              minLength="6"
              name="otpCode"
              pattern="[0-9]{6}"
              value={resetForm.otpCode}
              onChange={onResetChange}
              placeholder="Enter 6-digit OTP Code"
              required
            />

            <button type="submit" disabled={loading}>
              {loading ? 'Checking...' : 'Continue'}
            </button>

            <div className="secondary-link">
              Need to request another OTP?{' '}
              <button type="button" onClick={() => onSetView('forgot')}>
                Send again
              </button>
            </div>
          </form>
        )}

        {view === 'reset-password' && (
          <form className="form-card reset-card" onSubmit={onResetPassword}>
            <span className="role-badge">Change Password</span>
            <h2>Create New Password</h2>
            <p>Enter your new password to finish resetting your account.</p>

            <Field
              autoComplete="new-password"
              label="New Password"
              minLength="8"
              name="newPassword"
              type="password"
              value={resetForm.newPassword}
              onChange={onResetChange}
              placeholder="Enter New Password"
              required
            />
            <p className="password-rules">Use at least 8 characters with uppercase, lowercase, number, and special character.</p>
            <Field
              autoComplete="new-password"
              label="Confirm New Password"
              minLength="8"
              name="confirmPassword"
              type="password"
              value={resetForm.confirmPassword}
              onChange={onResetChange}
              placeholder="Enter Confirm New Password"
              required
            />

            <button type="submit" disabled={loading}>
              {loading ? 'Saving...' : 'Save Password'}
            </button>

            <div className="secondary-link">
              Wrong OTP?{' '}
              <button type="button" onClick={() => onSetView('reset-otp')}>
                Back to OTP
              </button>
            </div>
          </form>
        )}

        {view === 'register' && (
          <form className="form-card register-card" onSubmit={onRegister}>
            <h2>Sign Up</h2>
            <p>Fill out the form to create your account.</p>

            <div className="row">
              <Field label="First Name" name="firstName" value={registerForm.firstName} onChange={onRegisterChange} placeholder="Enter First Name" required />
              <Field label="Last Name" name="lastName" value={registerForm.lastName} onChange={onRegisterChange} placeholder="Enter Last Name" required />
            </div>

            <Field label="Email Address" name="email" type="email" value={registerForm.email} onChange={onRegisterChange} placeholder="Enter Email Address" required />
            <ContactNumberField label="Contact Number" name="contactNumber" value={registerForm.contactNumber} onChange={onRegisterChange} required />
            <Field label="Complete Address" name="address" value={registerForm.address} onChange={onRegisterChange} placeholder="Enter Address" />

            <button className="register-submit" type="submit" disabled={loading}>
              {loading ? 'Creating Account...' : 'Create Account'}
            </button>

            <div className="secondary-link">
              Already have an account?{' '}
              <button type="button" onClick={() => onSetView('login')}>
                Login here
              </button>
            </div>
          </form>
        )}

        {view === 'verify' && (
          <form className="form-card verify-card" onSubmit={onVerifyOtp}>
            <span className="role-badge">Email Verification</span>
            <h2>Verify OTP</h2>
            <p>
              Enter the OTP sent to{' '}
              <strong>{pendingVerification?.email || registerForm.email}</strong>.
            </p>

            <Field
              autoComplete="one-time-code"
              inputMode="numeric"
              label="OTP Code"
              maxLength="6"
              minLength="6"
              name="otpCode"
              pattern="[0-9]{6}"
              value={otpCode}
              onChange={(event) => onOtpCodeChange(event.target.value)}
              placeholder="Enter 6-digit OTP Code"
              required
            />

            <button className="verify-submit" type="submit" disabled={loading}>
              {loading ? 'Verifying...' : 'Verify and Continue'}
            </button>

            <div className="secondary-link">
              Wrong email?{' '}
              <button type="button" onClick={() => onSetView('register')}>
                Back to registration
              </button>
            </div>
          </form>
        )}
      </section>
      {actionModal && (
        <ActionModal
          modal={actionModal}
          onClose={onCloseActionModal}
        />
      )}
      {showForcePasswordChange && (
        <ForcePasswordChangeModal
          copy="Create a new password before continuing to your customer dashboard."
          error={forcePasswordError}
          form={forcePasswordForm}
          loading={loading}
          onChange={onForcePasswordChange}
          onSubmit={onForcePasswordSubmit}
        />
      )}
    </main>
  )
}
