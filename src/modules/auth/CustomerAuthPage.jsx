import React from 'react'
import { ActionModal, ContactNumberField, Field } from '../shared/SharedUi'
import { AuthIntro } from './AuthIntro'

export function CustomerAuthPage({
  actionModal,
  forgotForm,
  loading,
  loginForm,
  otpCode,
  pendingVerification,
  registerForm,
  resetForm,
  view,
  onCloseActionModal,
  onForgotChange,
  onForgotPassword,
  onLogin,
  onLoginChange,
  onOtpCodeChange,
  onRegister,
  onRegisterChange,
  onResetChange,
  onResetPassword,
  onSetView,
  onVerifyOtp,
}) {
  return (
    <main className="login-page customer-login-page">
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
              <label className="checkbox-label">
                <input type="checkbox" />
                Remember me
              </label>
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
          <form className="form-card" onSubmit={onResetPassword}>
            <span className="role-badge">Input OTP</span>
            <h2>Reset Password</h2>
            <p>Input the OTP sent to your email and create a new password.</p>

            <Field label="Email Address" name="email" type="email" value={resetForm.email} onChange={onResetChange} placeholder="Enter Email Address" required />
            <Field label="OTP Code" name="otpCode" value={resetForm.otpCode} onChange={onResetChange} placeholder="Enter OTP Code" required />
            <Field label="New Password" name="newPassword" type="password" value={resetForm.newPassword} onChange={onResetChange} placeholder="Enter New Password" required />
            <Field label="Confirm New Password" name="confirmPassword" type="password" value={resetForm.confirmPassword} onChange={onResetChange} placeholder="Enter Confirm New Password" required />

            <button type="submit" disabled={loading}>
              {loading ? 'Resetting...' : 'Reset Password'}
            </button>

            <div className="secondary-link">
              Need to request another OTP?{' '}
              <button type="button" onClick={() => onSetView('forgot')}>
                Send again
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
            <Field label="Password" name="password" type="password" value={registerForm.password} onChange={onRegisterChange} placeholder="Enter Password" required />
            <Field label="Confirm Password" name="confirmPassword" type="password" value={registerForm.confirmPassword} onChange={onRegisterChange} placeholder="Enter Confirm Password" required />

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
              label="OTP Code"
              name="otpCode"
              value={otpCode}
              onChange={(event) => onOtpCodeChange(event.target.value)}
              placeholder="Enter OTP Code"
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
    </main>
  )
}
