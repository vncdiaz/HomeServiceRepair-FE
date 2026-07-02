import React from 'react'

export function AuthIntro({ view }) {
  const isRegister = view === 'register'
  const isVerify = view === 'verify'
  const isForgot = view === 'forgot'
  const isReset = view === 'reset-otp' || view === 'reset-password'
  const isResetPassword = view === 'reset-password'
  const isAdmin = view === 'admin-login'
  const isTechnician = view === 'technician-login'

  return (
    <section className="left-panel">
      <h1>
        {isAdmin
          ? 'Manage bookings and technician assignment.'
          : isTechnician
          ? 'Manage assigned repair jobs.'
            : isReset
          ? isResetPassword ? 'Create your new password.' : 'Input your reset OTP.'
          : isForgot
            ? 'Recover your customer account.'
            : isVerify
          ? 'Verify your customer email.'
          : isRegister
            ? 'Create your customer account.'
            : 'Welcome back, customer.'}
      </h1>
      <p>
        {isAdmin
          ? 'Admins can review repair requests, assign technicians, monitor payments, and view service reports.'
          : isTechnician
          ? 'Technicians can view assigned jobs, check customer details, navigate to location, update status, and submit repair reports.'
            : isReset
          ? isResetPassword
            ? 'Set a new password after confirming the reset OTP.'
            : 'Use the OTP from your email to continue password recovery.'
          : isForgot
            ? 'Request a password reset OTP for your customer account.'
            : isVerify
          ? 'Complete OTP verification to activate your account login.'
          : isRegister
            ? 'Register to book phone repair services, track bookings, process payment, and submit feedback after repair.'
            : 'Login to book repair services, check booking status, pay, and send feedback.'}
      </p>

      <div className="features">
        <div className="feature">
          <h3>{isAdmin ? 'Repair Requests' : isTechnician ? 'Assigned Jobs' : isRegister ? 'Book Repair Online' : isForgot || isReset ? 'OTP Security' : 'Secure Access'}</h3>
          <p>
            {isAdmin
              ? 'Review incoming customer booking requests.'
              : isTechnician
                ? 'View all repair jobs assigned by the admin.'
                : isRegister
              ? 'Submit your phone issue, preferred schedule, and location.'
              : isForgot || isReset
                ? 'Password recovery is confirmed through a one-time code.'
              : 'Only authorized customer users can access this portal.'}
          </p>
        </div>
        <div className="feature">
          <h3>{isAdmin ? 'Reports' : isTechnician ? 'Repair Report' : isRegister ? 'Track Service Status' : isForgot || isReset ? 'Account Access' : 'Fast System Navigation'}</h3>
          <p>
            {isAdmin
              ? 'Monitor completed repairs, payments, and technician performance.'
              : isTechnician
                ? 'Submit diagnosis, parts used, service cost, and completion status.'
                : isRegister
              ? 'Monitor your booking from submission to completion.'
              : isForgot || isReset
                ? 'After reset, log in again to continue booking and tracking repairs.'
              : 'After login, users are redirected to their own dashboard modules.'}
          </p>
        </div>
      </div>
    </section>
  )
}
