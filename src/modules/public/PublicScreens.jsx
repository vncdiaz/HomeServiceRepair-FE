import React from 'react'
import { BrandLogo } from '../shared/SharedUi'

export function LandingPage({ onLogin, onRegister }) {
  function scrollToSection(sectionId) {
    document.getElementById(sectionId)?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    })
  }

  return (
    <main className="landing-body">
      <header className="landing-nav">
        <div className="landing-brand">
          <BrandLogo />
          <span>Phone Repair Home Service</span>
        </div>

        <nav className="landing-links" aria-label="Landing page sections">
          <button type="button" onClick={() => scrollToSection('services')}>Services</button>
          <button type="button" onClick={() => scrollToSection('process')}>Process</button>
          <button type="button" onClick={() => scrollToSection('coverage')}>Coverage</button>
        </nav>

        <button className="landing-login" type="button" onClick={onLogin}>
          Login
        </button>
      </header>

      <section className="landing-hero">
        <div className="landing-copy">
          <p className="landing-eyebrow">Phone Repair Home Service</p>
          <h1>Phone repair at home, booked in minutes.</h1>
          <p>
            Request a trusted technician for screen damage, battery issues,
            charging problems, water damage, and phone software support without
            leaving your home.
          </p>

          <div className="landing-actions">
            <button className="btn" type="button" onClick={onRegister}>
              Book a Repair
            </button>
            <button className="btn btn-light" type="button" onClick={onLogin}>
              I already have an account
            </button>
          </div>
        </div>

        <div className="appointment-panel" aria-label="Booking appointment preview">
          <div className="appointment-card">
            <div className="appointment-top">
              <div>
                <span className="role-badge">Booking Appointment</span>
                <h2>Schedule home repair</h2>
              </div>
              <div className="mini-logo" aria-hidden="true">
                <span className="mini-phone" />
              </div>
            </div>

            <div className="calendar-card">
              <div className="calendar-head">
                <strong>June 2026</strong>
                <span>Available slots</span>
              </div>
              <div className="calendar-grid" aria-label="Appointment calendar preview">
                {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day, index) => (
                  <b key={`${day}-${index}`}>{day}</b>
                ))}
                {[8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21].map((day) => (
                  <button
                    className={day === 15 ? 'selected' : day === 18 || day === 20 ? 'available' : ''}
                    key={day}
                    type="button"
                  >
                    {day}
                  </button>
                ))}
              </div>
            </div>

            <div className="appointment-fields">
              <div>
                <label>Repair Type</label>
                <span>Screen Damage</span>
              </div>
              <div className="appointment-row">
                <div>
                  <label>Date</label>
                  <span>June 15</span>
                </div>
                <div>
                  <label>Time</label>
                  <span>10:30 AM</span>
                </div>
              </div>
              <div>
                <label>Home Address</label>
                <span>General Trias, Cavite</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="landing-section" id="services">
        <div className="section-heading">
          <h2>Repair services customers can request</h2>
          <p>Choose the phone issue, preferred schedule, and home location.</p>
        </div>

        <div className="landing-grid">
          <article className="landing-card">
            <img
              className="service-photo"
              src="/images/service-screen-repair.png"
              alt="Technician repairing a cracked smartphone screen"
            />
            <h3>Screen Damage</h3>
            <p>Cracked glass, touch issues, display lines, and replacement requests.</p>
          </article>
          <article className="landing-card">
            <img
              className="service-photo"
              src="/images/service-battery-charging.png"
              alt="Technician repairing smartphone battery and charging parts"
            />
            <h3>Battery and Charging</h3>
            <p>Battery replacement, fast-drain checks, and charging port concerns.</p>
          </article>
          <article className="landing-card">
            <img
              className="service-photo"
              src="/images/service-software-support.png"
              alt="Technician diagnosing smartphone software using a laptop"
            />
            <h3>Software Support</h3>
            <p>Phone setup, performance issues, app problems, and system checks.</p>
          </article>
        </div>
      </section>

      <section className="landing-section process-band" id="process">
        <div className="section-heading">
          <h2>How home service works</h2>
          <p>Track every repair request from booking to completion.</p>
        </div>

        <div className="process-grid">
          <div><strong>01</strong><span>Create a booking</span></div>
          <div><strong>02</strong><span>Wait for technician assignment</span></div>
          <div><strong>03</strong><span>Complete repair and payment</span></div>
        </div>
      </section>

      <section className="landing-section final-cta" id="coverage">
        <div>
          <h2>Ready to repair your phone at home?</h2>
          <p>Create a customer account to book, track, pay, and leave feedback.</p>
        </div>
        <button className="btn" type="button" onClick={onRegister}>
          Create Customer Account
        </button>
      </section>
    </main>
  )
}

export function StaffLandingPage({ onAdminLogin, onTechnicianLogin }) {
  return (
    <main className="landing-body staff-landing">
      <header className="landing-nav">
        <div className="landing-brand">
          <BrandLogo />
          <span>Phone Repair Staff</span>
        </div>

        <nav className="landing-links" aria-label="Staff login options">
          <button type="button" onClick={onAdminLogin}>Admin Login</button>
          <button type="button" onClick={onTechnicianLogin}>Technician Login</button>
        </nav>
      </header>

      <section className="landing-hero staff-hero">
        <div className="landing-copy">
          <p className="landing-eyebrow">Phone Repair Admin</p>
          <h1>Staff access for repair operations.</h1>
          <p>
            Admin users can manage repair requests and assignments. Technicians
            can open assigned jobs, customer details, navigation, status, and reports.
          </p>

          <div className="landing-actions">
            <button className="btn" type="button" onClick={onAdminLogin}>
              Continue as Admin
            </button>
            <button className="btn btn-light" type="button" onClick={onTechnicianLogin}>
              Continue as Technician
            </button>
          </div>
        </div>

        <div className="landing-card staff-card">
          <h2>Staff Modules</h2>
          <div className="feature-list">
            <div className="feature"><h3>Admin</h3><p>Repair Requests, Assign Technician, Technicians, Payments, and Reports.</p></div>
            <div className="feature"><h3>Technician</h3><p>Assigned Jobs, Customer Details, Navigation, Repair Report, and Status.</p></div>
          </div>
        </div>
      </section>
    </main>
  )
}
