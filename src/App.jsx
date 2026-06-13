import React, { useEffect, useMemo, useState } from 'react'
import {
  createBooking,
  createTechnician,
  deleteBooking,
  deleteTechnician,
  forgotCustomerPassword,
  getCustomerBookings,
  getTechnicians,
  loginAdmin,
  loginCustomer,
  loginTechnician,
  registerCustomer,
  resetCustomerPassword,
  searchLocationSuggestions,
  updateBooking,
  updateTechnician,
  verifyCustomerOtp,
} from './api'
import { clearBookingFields, getEmptyBookingForm } from './bookingForm'
import './App.css'

const initialLoginForm = {
  email: '',
  password: '',
}

const initialRoleLoginForms = {
  admin: { email: '', password: '' },
  technician: { email: '', password: '' },
}

const initialRegisterForm = {
  firstName: '',
  lastName: '',
  email: '',
  contactNumber: '',
  address: '',
  password: '',
  confirmPassword: '',
}

const initialForgotForm = {
  email: '',
}

const initialResetForm = {
  email: '',
  otpCode: '',
  newPassword: '',
  confirmPassword: '',
}

const initialTechnicianForm = {
  email: '',
  password: '',
  firstName: '',
  lastName: '',
  contactNumber: '',
  area: '',
  specialization: '',
  availabilityStatus: 'AVAILABLE',
  availableDays: '',
  availableStartTime: '',
  availableEndTime: '',
}

const technicianAvailabilityDays = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
]

function getStoredSession() {
  const saved = localStorage.getItem('hsr.customer.session')

  if (!saved) return null

  try {
    return JSON.parse(saved)
  } catch {
    localStorage.removeItem('hsr.customer.session')
    return null
  }
}

function getSessionRole(session) {
  return String(session?.role || session?.activeRole || '').toUpperCase()
}

function isExpectedRole(session, expectedRole) {
  return getSessionRole(session) === expectedRole
}

function getGoogleMapsEmbedUrl({ latitude, longitude, mapSearch, fullAddress }, customer, useAddressFallback = true) {
  const location = latitude && longitude
    ? `${latitude},${longitude}`
    : mapSearch || (useAddressFallback ? fullAddress || customer?.address : '') || 'General Trias Cavite Philippines'

  return `https://www.google.com/maps?q=${encodeURIComponent(location)}&output=embed`
}

function getGoogleMapsSearchUrl({ latitude, longitude, mapSearch, fullAddress }, customer, useAddressFallback = true) {
  const location = latitude && longitude
    ? `${latitude},${longitude}`
    : mapSearch || (useAddressFallback ? fullAddress || customer?.address : '') || 'General Trias Cavite Philippines'

  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}`
}

function isValidCoordinate(latitude, longitude) {
  const lat = Number(latitude)
  const lng = Number(longitude)

  return (
    Number.isFinite(lat)
    && Number.isFinite(lng)
    && lat >= -90
    && lat <= 90
    && lng >= -180
    && lng <= 180
  )
}

function parsePinnedLocationCoordinates(value) {
  const text = String(value || '').trim()

  if (!text) return null

  let decodedText = text
  try {
    decodedText = decodeURIComponent(text)
  } catch {
    decodedText = text
  }

  const patterns = [
    /@(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/,
    /[?&](?:q|query|ll)=(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/,
    /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/,
    /\b(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)\b/,
  ]

  for (const pattern of patterns) {
    const match = decodedText.match(pattern)

    if (match && isValidCoordinate(match[1], match[2])) {
      return {
        latitude: match[1],
        longitude: match[2],
      }
    }
  }

  return null
}

function prepareBookingForSubmit(bookingForm, customer) {
  let resolvedBookingForm = bookingForm
  const pinnedCoordinates = parsePinnedLocationCoordinates(bookingForm.mapSearch)

  if (pinnedCoordinates) {
    resolvedBookingForm = {
      ...resolvedBookingForm,
      pinnedLocation: getGoogleMapsSearchUrl({
        latitude: pinnedCoordinates.latitude,
        longitude: pinnedCoordinates.longitude,
      }, customer),
      latitude: pinnedCoordinates.latitude,
      longitude: pinnedCoordinates.longitude,
    }
  }

  const requiredFields = [
    ['Device type', resolvedBookingForm.deviceBrand],
    ['Device model', resolvedBookingForm.deviceModel],
    ['Repair issue', resolvedBookingForm.repairCategory],
    ['Issue description', resolvedBookingForm.issueDescription],
    ['Preferred date', resolvedBookingForm.preferredDate],
    ['Preferred time', resolvedBookingForm.preferredTime],
    ['Complete address', resolvedBookingForm.fullAddress],
    ['Pinned location search', resolvedBookingForm.mapSearch],
  ]
  const missingField = requiredFields.find(([, value]) => !String(value || '').trim())

  if (missingField) {
    throw new Error(`${missingField[0]} is required.`)
  }

  if (!resolvedBookingForm.latitude || !resolvedBookingForm.longitude) {
    throw new Error('Please search and select your pinned location before submitting.')
  }

  if (!resolvedBookingForm.pinnedLocation) {
    resolvedBookingForm = {
      ...resolvedBookingForm,
      pinnedLocation: getGoogleMapsSearchUrl(resolvedBookingForm, customer, false),
    }
  }

  return resolvedBookingForm
}

function buildBookingPayload(bookingForm, customer) {
  return {
    ...bookingForm,
    customerId: customer.customerId,
    latitude: Number(bookingForm.latitude),
    longitude: Number(bookingForm.longitude),
    preferredTime: bookingForm.preferredTime
      ? `${String(bookingForm.preferredTime).slice(0, 5)}:00`
      : '',
  }
}

function bookingToForm(booking) {
  return {
    deviceBrand: booking.deviceBrand || '',
    deviceModel: booking.deviceModel || '',
    repairCategory: booking.repairCategory || 'SCREEN_REPAIR',
    issueDescription: booking.issueDescription || '',
    fullAddress: booking.fullAddress || '',
    mapSearch: booking.latitude && booking.longitude
      ? `${booking.latitude},${booking.longitude}`
      : booking.fullAddress || '',
    pinnedLocation: getGoogleMapsSearchUrl({
      latitude: booking.latitude,
      longitude: booking.longitude,
      fullAddress: booking.fullAddress,
    }),
    latitude: booking.latitude || '',
    longitude: booking.longitude || '',
    preferredDate: booking.preferredDate || '',
    preferredTime: booking.preferredTime ? String(booking.preferredTime).slice(0, 5) : '',
  }
}

function getInitialView(initialView, session, initialPath) {
  if (initialView) return initialView
  if (session) return 'dashboard'

  const pathname = initialPath || globalThis.location?.pathname || '/'

  if (pathname.startsWith('/phoneRepairAdmin')) {
    if (pathname.includes('technician')) return 'technician-login'
    if (pathname.includes('admin')) return 'admin-login'
    return 'staff-landing'
  }

  return 'landing'
}

function getPublicEntryView() {
  const pathname = globalThis.location?.pathname || '/'
  return pathname.startsWith('/phoneRepairAdmin') ? 'staff-landing' : 'landing'
}

function App({ initialView, initialModule, initialPath, initialBookings = [], initialTechnicians = [] } = {}) {
  const [session, setSession] = useState(getStoredSession)
  const [view, setView] = useState(() => getInitialView(initialView, session, initialPath))
  const [loginForm, setLoginForm] = useState(initialLoginForm)
  const [roleLoginForms, setRoleLoginForms] = useState(initialRoleLoginForms)
  const [registerForm, setRegisterForm] = useState(initialRegisterForm)
  const [forgotForm, setForgotForm] = useState(initialForgotForm)
  const [resetForm, setResetForm] = useState(initialResetForm)
  const [bookingForm, setBookingForm] = useState(getEmptyBookingForm)
  const [pendingVerification, setPendingVerification] = useState(null)
  const [otpCode, setOtpCode] = useState('')
  const [bookings, setBookings] = useState(initialBookings)
  const [selectedBooking, setSelectedBooking] = useState(initialBookings[0] || null)
  const [activeModule, setActiveModule] = useState(initialModule || 'dashboard')
  const [message, setMessage] = useState(null)
  const [actionModal, setActionModal] = useState(null)
  const [loading, setLoading] = useState(false)
  const [locationLoading, setLocationLoading] = useState(false)
  const [locationSuggestions, setLocationSuggestions] = useState([])

  const customer = session?.customer
  const token = session?.token
  const sessionRole = getSessionRole(session)

  const customerName = useMemo(() => {
    if (!customer) return 'Customer'
    return [customer.firstName, customer.lastName].filter(Boolean).join(' ')
  }, [customer])

  useEffect(() => {
    if (session) {
      localStorage.setItem('hsr.customer.session', JSON.stringify(session))
      return
    }

    localStorage.removeItem('hsr.customer.session')
  }, [session])

  useEffect(() => {
    if (!token || !customer?.customerId || sessionRole !== 'CUSTOMER') return

    getCustomerBookings(customer.customerId, token)
      .then(setBookings)
      .catch((error) => setMessage({ type: 'error', text: error.message }))
  }, [customer?.customerId, sessionRole, token])

  function updateForm(setter) {
    return (event) => {
      const { name, value } = event.target
      setter((current) => ({ ...current, [name]: value }))
    }
  }

  function updateBookingForm(event) {
    const { name, value } = event.target
    setBookingForm((current) => {
      if (name === 'mapSearch') {
        const coordinates = parsePinnedLocationCoordinates(value)
        const pinnedLocation = coordinates
          ? getGoogleMapsSearchUrl({
            latitude: coordinates.latitude,
            longitude: coordinates.longitude,
          }, customer)
          : ''

        return {
          ...current,
          mapSearch: value,
          pinnedLocation,
          latitude: coordinates?.latitude || '',
          longitude: coordinates?.longitude || '',
        }
      }

      return { ...current, [name]: value }
    })
  }

  async function handleLogin(event) {
    event.preventDefault()
    setMessage(null)
    setLoading(true)

    try {
      const response = await loginCustomer(loginForm)
      if (!isExpectedRole(response.data, 'CUSTOMER')) {
        throw new Error('This login page is only for customer accounts.')
      }
      setSession(response.data)
      setView('dashboard')
      setMessage({ type: 'success', text: response.message })
    } catch (error) {
      setMessage({ type: 'error', text: error.message })
    } finally {
      setLoading(false)
    }
  }

  async function handleRoleLogin(event, role) {
    event.preventDefault()
    setMessage(null)
    setLoading(true)

    const expectedRole = role.toUpperCase()
    const login = role === 'admin' ? loginAdmin : loginTechnician

    try {
      const response = await login(roleLoginForms[role])
      if (!isExpectedRole(response.data, expectedRole)) {
        throw new Error(`This login page is only for ${role} accounts.`)
      }
      setSession({ ...response.data, activeRole: expectedRole })
      setView('dashboard')
      setMessage({ type: 'success', text: response.message })
    } catch (error) {
      setMessage({ type: 'error', text: error.message })
    } finally {
      setLoading(false)
    }
  }

  async function handleRegister(event) {
    event.preventDefault()
    setMessage(null)

    if (registerForm.password !== registerForm.confirmPassword) {
      setMessage({ type: 'error', text: 'Passwords do not match.' })
      return
    }

    setLoading(true)

    try {
      const response = await registerCustomer({
        email: registerForm.email,
        password: registerForm.password,
        firstName: registerForm.firstName,
        lastName: registerForm.lastName,
        contactNumber: registerForm.contactNumber,
        address: registerForm.address,
      })

      setPendingVerification(response.data)
      setView('verify')
      setMessage({ type: 'success', text: response.message })
    } catch (error) {
      setMessage({ type: 'error', text: error.message })
    } finally {
      setLoading(false)
    }
  }

  async function handleVerifyOtp(event) {
    event.preventDefault()
    setMessage(null)
    setLoading(true)

    try {
      const response = await verifyCustomerOtp({
        email: pendingVerification?.email || registerForm.email,
        otpCode,
      })
      setSession(response.data)
      setPendingVerification(null)
      setOtpCode('')
      setView('dashboard')
      setMessage({ type: 'success', text: response.message })
    } catch (error) {
      setMessage({ type: 'error', text: error.message })
    } finally {
      setLoading(false)
    }
  }

  async function handleForgotPassword(event) {
    event.preventDefault()
    setMessage(null)
    setLoading(true)

    try {
      const response = await forgotCustomerPassword(forgotForm)
      setResetForm((current) => ({ ...current, email: forgotForm.email }))
      setView('reset-otp')
      setMessage({ type: 'success', text: response.message })
    } catch (error) {
      setMessage({ type: 'error', text: error.message })
    } finally {
      setLoading(false)
    }
  }

  async function handleResetPassword(event) {
    event.preventDefault()
    setMessage(null)

    if (resetForm.newPassword !== resetForm.confirmPassword) {
      setMessage({ type: 'error', text: 'Passwords do not match.' })
      return
    }

    setLoading(true)

    try {
      const response = await resetCustomerPassword({
        email: resetForm.email,
        otpCode: resetForm.otpCode,
        newPassword: resetForm.newPassword,
      })
      setForgotForm(initialForgotForm)
      setResetForm(initialResetForm)
      setView('login')
      setMessage({ type: 'success', text: `${response.message} You can now log in.` })
    } catch (error) {
      setMessage({ type: 'error', text: error.message })
    } finally {
      setLoading(false)
    }
  }

  async function handleCreateBooking(event) {
    event.preventDefault()
    setMessage(null)

    try {
      const resolvedBookingForm = prepareBookingForSubmit(bookingForm, customer)
      setBookingForm(resolvedBookingForm)
      setLoading(true)
      const response = await createBooking(
        buildBookingPayload(resolvedBookingForm, customer),
        token,
      )

      setBookings((current) => [response.data, ...current])
      clearBookingFields(setBookingForm, setLocationSuggestions)
      setActionModal({ type: 'success', title: 'Booking Submitted', text: response.message })
    } catch (error) {
      setActionModal({ type: 'error', title: 'Booking Error', text: error.message })
    } finally {
      setLoading(false)
    }
  }

  async function handleUpdateBooking(event) {
    event.preventDefault()
    setMessage(null)

    if (!selectedBooking?.bookingId) {
      setActionModal({ type: 'error', title: 'Update Error', text: 'Select a booking before updating.' })
      return
    }

    try {
      const resolvedBookingForm = prepareBookingForSubmit(bookingForm, customer)
      setBookingForm(resolvedBookingForm)
      setLoading(true)
      const response = await updateBooking(
        selectedBooking.bookingId,
        buildBookingPayload(resolvedBookingForm, customer),
        token,
      )

      setBookings((current) => current.map((booking) => (
        booking.bookingId === selectedBooking.bookingId ? response.data : booking
      )))
      setSelectedBooking(response.data)
      clearBookingFields(setBookingForm, setLocationSuggestions)
      setActiveModule('booking-details')
      setActionModal({ type: 'success', title: 'Booking Updated', text: response.message })
    } catch (error) {
      setActionModal({ type: 'error', title: 'Update Error', text: error.message })
    } finally {
      setLoading(false)
    }
  }

  async function handleDeleteBooking(booking) {
    setMessage(null)

    if (!booking?.bookingId) {
      setActionModal({ type: 'error', title: 'Delete Error', text: 'Select a booking before deleting.' })
      return
    }

    const confirmed = typeof globalThis.confirm === 'function'
      ? globalThis.confirm(`Delete booking ${booking.bookingReference}?`)
      : true

    if (!confirmed) return

    try {
      setLoading(true)
      const response = await deleteBooking(booking.bookingId, token)
      setBookings((current) => current.filter((item) => item.bookingId !== booking.bookingId))
      if (selectedBooking?.bookingId === booking.bookingId) {
        setSelectedBooking(null)
      }
      setActiveModule('my-bookings')
      setActionModal({ type: 'success', title: 'Booking Deleted', text: response.message })
    } catch (error) {
      setActionModal({ type: 'error', title: 'Delete Error', text: error.message })
    } finally {
      setLoading(false)
    }
  }

  async function handleSearchBookingLocation() {
    const pinnedCoordinates = parsePinnedLocationCoordinates(bookingForm.mapSearch)

    if (pinnedCoordinates) {
      const pinnedLocation = getGoogleMapsSearchUrl({
        latitude: pinnedCoordinates.latitude,
        longitude: pinnedCoordinates.longitude,
      }, customer)

      setBookingForm((current) => ({
        ...current,
        pinnedLocation,
        latitude: pinnedCoordinates.latitude,
        longitude: pinnedCoordinates.longitude,
      }))
      setLocationSuggestions([])
      setMessage({ type: 'success', text: 'Pinned Google Maps coordinates are ready to save.' })
      return
    }

    const query = bookingForm.mapSearch

    if (!query) {
      setMessage({ type: 'error', text: 'Enter a pinned location before searching Google Maps.' })
      return
    }

    setMessage(null)
    setLocationLoading(true)

    try {
      const suggestions = await searchLocationSuggestions(query)
      setLocationSuggestions(suggestions)
      selectLocationSuggestion(suggestions[0], 'Location suggestions found. Select the exact address if needed.')
    } catch {
      setLocationSuggestions([])
      setMessage({
        type: 'error',
        text: 'Location was not found. Search a more specific place or paste latitude, longitude from Google Maps.',
      })
    } finally {
      setLocationLoading(false)
    }
  }

  function selectLocationSuggestion(location, successMessage = 'Location selected. Coordinates will be saved with the booking.') {
    setBookingForm((current) => ({
      ...current,
      mapSearch: location.address,
      pinnedLocation: getGoogleMapsSearchUrl(location, customer, false),
      latitude: location.latitude,
      longitude: location.longitude,
    }))
    setMessage({ type: 'success', text: successMessage })
  }

  function handleLogout() {
    setSession(null)
    setBookings([])
    setSelectedBooking(null)
    setLoginForm(initialLoginForm)
    setRoleLoginForms(initialRoleLoginForms)
    setView(getPublicEntryView())
    setMessage({ type: 'success', text: 'You have been logged out.' })
  }

  function handleViewBooking(booking) {
    setSelectedBooking(booking)
    setActiveModule('booking-details')
  }

  function handleEditBooking(booking) {
    setSelectedBooking(booking)
    setBookingForm(bookingToForm(booking))
    setLocationSuggestions([])
    setActiveModule('edit-booking')
  }

  if (session && view === 'dashboard' && sessionRole === 'ADMIN') {
    return <RoleDashboard initialModule={initialModule} initialTechnicians={initialTechnicians} role="admin" session={session} message={message} onLogout={handleLogout} />
  }

  if (session && view === 'dashboard' && sessionRole === 'TECHNICIAN') {
    return <RoleDashboard initialModule={initialModule} initialTechnicians={initialTechnicians} role="technician" session={session} message={message} onLogout={handleLogout} />
  }

  if (session && view === 'dashboard') {
    return (
      <div className="app">
        <aside className="sidebar">
          <div className="brand">
            <div className="logo">C</div>
            <span>Customer</span>
          </div>
          <nav className="menu">
            <button className={activeModule === 'dashboard' ? 'active' : ''} type="button" onClick={() => setActiveModule('dashboard')}>Dashboard</button>
            <button className={activeModule === 'book-repair' ? 'active' : ''} type="button" onClick={() => setActiveModule('book-repair')}>Book Repair</button>
            <button className={activeModule === 'my-bookings' ? 'active' : ''} type="button" onClick={() => setActiveModule('my-bookings')}>My Bookings</button>
            <button className={activeModule === 'payment' ? 'active' : ''} type="button" onClick={() => setActiveModule('payment')}>Payment</button>
            <button className={activeModule === 'feedback' ? 'active' : ''} type="button" onClick={() => setActiveModule('feedback')}>Feedback</button>
            <button className={activeModule === 'profile' ? 'active' : ''} type="button" onClick={() => setActiveModule('profile')}>Profile</button>
          </nav>
          <button className="sidebar-logout" type="button" onClick={handleLogout}>
            Logout
          </button>
        </aside>

        <main className="main">
          {message && <StatusMessage message={message} />}

          {activeModule === 'dashboard' && (
            <CustomerDashboard customerName={customerName} bookings={bookings} />
          )}

          {activeModule === 'book-repair' && (
            <BookRepairPage
              bookingForm={bookingForm}
              customer={customer}
              locationLoading={locationLoading}
              locationSuggestions={locationSuggestions}
              loading={loading}
              onChange={updateBookingForm}
              onClear={() => clearBookingFields(setBookingForm, setLocationSuggestions)}
              onSearchLocation={handleSearchBookingLocation}
              onSelectLocation={selectLocationSuggestion}
              onSubmit={handleCreateBooking}
            />
          )}

          {activeModule === 'edit-booking' && (
            <BookRepairPage
              bookingForm={bookingForm}
              customer={customer}
              locationLoading={locationLoading}
              locationSuggestions={locationSuggestions}
              loading={loading}
              mode="edit"
              onCancel={() => {
                clearBookingFields(setBookingForm, setLocationSuggestions)
                setActiveModule('booking-details')
              }}
              onChange={updateBookingForm}
              onClear={() => clearBookingFields(setBookingForm, setLocationSuggestions)}
              onSearchLocation={handleSearchBookingLocation}
              onSelectLocation={selectLocationSuggestion}
              onSubmit={handleUpdateBooking}
            />
          )}

          {activeModule === 'my-bookings' && (
            <MyBookingsPage
              bookings={bookings}
              onDeleteBooking={handleDeleteBooking}
              onEditBooking={handleEditBooking}
              onViewBooking={handleViewBooking}
            />
          )}

          {activeModule === 'booking-details' && (
            <BookingDetailsPage
              booking={selectedBooking}
              onBack={() => setActiveModule('my-bookings')}
            />
          )}

          {activeModule === 'payment' && <PaymentPage />}

          {activeModule === 'feedback' && <FeedbackPage />}

          {activeModule === 'profile' && (
            <ProfilePage customer={customer} email={session.email} customerName={customerName} />
          )}
        </main>

        {actionModal && (
          <ActionModal
            modal={actionModal}
            onClose={() => setActionModal(null)}
          />
        )}
      </div>
    )
  }

  if (view === 'landing') {
    return (
      <LandingPage
        onLogin={() => setView('login')}
        onRegister={() => setView('register')}
      />
    )
  }

  if (view === 'staff-landing') {
    return (
      <StaffLandingPage
        onAdminLogin={() => setView('admin-login')}
        onTechnicianLogin={() => setView('technician-login')}
      />
    )
  }

  return (
    <main className="login-page">
      <AuthIntro view={view} />

      <section className="right-panel">
        {message && <StatusMessage message={message} />}

        {view === 'login' && (
          <form className="form-card" onSubmit={handleLogin}>
            <span className="role-badge">Home Service Login</span>
            <h2>Login</h2>
            <p>Enter your account details to continue.</p>

            <Field
              label="Email Address"
              name="email"
              type="email"
              value={loginForm.email}
              onChange={updateForm(setLoginForm)}
              placeholder="Enter email address"
              required
            />
            <Field
              label="Password"
              name="password"
              type="password"
              value={loginForm.password}
              onChange={updateForm(setLoginForm)}
              placeholder="Enter password"
              required
            />

            <div className="options">
              <label className="checkbox-label">
                <input type="checkbox" />
                Remember me
              </label>
              <button className="link-button" type="button" onClick={() => setView('forgot')}>
                Forgot password?
              </button>
            </div>

            <button type="submit" disabled={loading}>
              {loading ? 'Logging in...' : 'Login'}
            </button>

            <div className="secondary-link">
              No account yet?{' '}
              <button type="button" onClick={() => setView('register')}>
                Create customer account
              </button>
            </div>
          </form>
        )}

        {view === 'admin-login' && (
          <RoleLoginForm
            role="admin"
            form={roleLoginForms.admin}
            loading={loading}
            onChange={(event) => {
              const { name, value } = event.target
              setRoleLoginForms((current) => ({
                ...current,
                admin: { ...current.admin, [name]: value },
              }))
            }}
            onSubmit={(event) => handleRoleLogin(event, 'admin')}
            onCustomerLogin={() => setView('login')}
          />
        )}

        {view === 'technician-login' && (
          <RoleLoginForm
            role="technician"
            form={roleLoginForms.technician}
            loading={loading}
            onChange={(event) => {
              const { name, value } = event.target
              setRoleLoginForms((current) => ({
                ...current,
                technician: { ...current.technician, [name]: value },
              }))
            }}
            onSubmit={(event) => handleRoleLogin(event, 'technician')}
            onCustomerLogin={() => setView('login')}
          />
        )}

        {view === 'forgot' && (
          <form className="form-card" onSubmit={handleForgotPassword}>
            <span className="role-badge">Password Recovery</span>
            <h2>Forgot Password</h2>
            <p>Enter your customer email address and we will send a reset OTP.</p>

            <Field
              label="Email Address"
              name="email"
              type="email"
              value={forgotForm.email}
              onChange={updateForm(setForgotForm)}
              placeholder="Enter email address"
              required
            />

            <button type="submit" disabled={loading}>
              {loading ? 'Sending OTP...' : 'Send OTP'}
            </button>

            <div className="secondary-link">
              Remember your password?{' '}
              <button type="button" onClick={() => setView('login')}>
                Back to login
              </button>
            </div>
          </form>
        )}

        {view === 'reset-otp' && (
          <form className="form-card" onSubmit={handleResetPassword}>
            <span className="role-badge">Input OTP</span>
            <h2>Reset Password</h2>
            <p>Input the OTP sent to your email and create a new password.</p>

            <Field
              label="Email Address"
              name="email"
              type="email"
              value={resetForm.email}
              onChange={updateForm(setResetForm)}
              placeholder="Enter email address"
              required
            />
            <Field
              label="OTP Code"
              name="otpCode"
              value={resetForm.otpCode}
              onChange={updateForm(setResetForm)}
              placeholder="6-digit OTP"
              required
            />
            <Field
              label="New Password"
              name="newPassword"
              type="password"
              value={resetForm.newPassword}
              onChange={updateForm(setResetForm)}
              placeholder="Create new password"
              required
            />
            <Field
              label="Confirm New Password"
              name="confirmPassword"
              type="password"
              value={resetForm.confirmPassword}
              onChange={updateForm(setResetForm)}
              placeholder="Confirm new password"
              required
            />

            <button type="submit" disabled={loading}>
              {loading ? 'Resetting...' : 'Reset Password'}
            </button>

            <div className="secondary-link">
              Need to request another OTP?{' '}
              <button type="button" onClick={() => setView('forgot')}>
                Send again
              </button>
            </div>
          </form>
        )}

        {view === 'register' && (
          <form className="form-card" onSubmit={handleRegister}>
            <span className="role-badge">Customer Registration</span>
            <h2>Sign Up</h2>
            <p>Fill out the form to create your account.</p>

            <div className="row">
              <Field
                label="First Name"
                name="firstName"
                value={registerForm.firstName}
                onChange={updateForm(setRegisterForm)}
                placeholder="First name"
                required
              />
              <Field
                label="Last Name"
                name="lastName"
                value={registerForm.lastName}
                onChange={updateForm(setRegisterForm)}
                placeholder="Last name"
                required
              />
            </div>

            <Field
              label="Email Address"
              name="email"
              type="email"
              value={registerForm.email}
              onChange={updateForm(setRegisterForm)}
              placeholder="Enter email address"
              required
            />
            <Field
              label="Contact Number"
              name="contactNumber"
              value={registerForm.contactNumber}
              onChange={updateForm(setRegisterForm)}
              placeholder="09XX-XXX-XXXX"
            />
            <Field
              label="Complete Address"
              name="address"
              value={registerForm.address}
              onChange={updateForm(setRegisterForm)}
              placeholder="House No., Street, Barangay, City"
            />
            <Field
              label="Password"
              name="password"
              type="password"
              value={registerForm.password}
              onChange={updateForm(setRegisterForm)}
              placeholder="Create password"
              required
            />
            <Field
              label="Confirm Password"
              name="confirmPassword"
              type="password"
              value={registerForm.confirmPassword}
              onChange={updateForm(setRegisterForm)}
              placeholder="Confirm password"
              required
            />

            <button type="submit" disabled={loading}>
              {loading ? 'Creating Account...' : 'Create Account'}
            </button>

            <div className="secondary-link">
              Already have an account?{' '}
              <button type="button" onClick={() => setView('login')}>
                Login here
              </button>
            </div>
          </form>
        )}

        {view === 'verify' && (
          <form className="form-card" onSubmit={handleVerifyOtp}>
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
              onChange={(event) => setOtpCode(event.target.value)}
              placeholder="6-digit OTP"
              required
            />

            <button type="submit" disabled={loading}>
              {loading ? 'Verifying...' : 'Verify and Continue'}
            </button>

            <div className="secondary-link">
              Wrong email?{' '}
              <button type="button" onClick={() => setView('register')}>
                Back to registration
              </button>
            </div>
          </form>
        )}
      </section>
    </main>
  )
}

function LandingPage({ onLogin, onRegister }) {
  return (
    <main className="landing-body">
      <header className="landing-nav">
        <div className="landing-brand">
          <div className="landing-logo" aria-hidden="true">
            <span className="logo-phone" />
            <span className="logo-spark" />
          </div>
          <span>Phone Repair Home Service</span>
        </div>

        <nav className="landing-links" aria-label="Landing page sections">
          <a href="#services">Services</a>
          <a href="#process">Process</a>
          <a href="#coverage">Coverage</a>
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

function StaffLandingPage({ onAdminLogin, onTechnicianLogin }) {
  return (
    <main className="landing-body staff-landing">
      <header className="landing-nav">
        <div className="landing-brand">
          <div className="landing-logo">S</div>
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

function RoleLoginForm({ role, form, loading, onChange, onSubmit, onCustomerLogin }) {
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
        placeholder="Enter password"
        required
      />

      <button type="submit" disabled={loading}>
        {loading ? 'Logging in...' : title}
      </button>

      <div className="secondary-link">
        Customer account?{' '}
        <button type="button" onClick={onCustomerLogin}>
          Back to customer login
        </button>
      </div>
    </form>
  )
}

function RoleDashboard({ initialModule, initialTechnicians, role, session, message, onLogout }) {
  const isAdmin = role === 'admin'
  const [activeModule, setActiveModule] = useState(initialModule || 'dashboard')
  const [technicians, setTechnicians] = useState(initialTechnicians || [])
  const [technicianForm, setTechnicianForm] = useState(initialTechnicianForm)
  const [selectedTechnician, setSelectedTechnician] = useState(null)
  const [technicianMode, setTechnicianMode] = useState('list')
  const [technicianMessage, setTechnicianMessage] = useState(null)
  const modules = isAdmin
    ? ['dashboard', 'repair-requests', 'assign-technician', 'technicians', 'payments', 'reports']
    : ['dashboard', 'assigned-jobs', 'customer-details', 'navigation', 'repair-report', 'status']
  const labels = {
    dashboard: 'Dashboard',
    'repair-requests': 'Repair Requests',
    'assign-technician': 'Assign Technician',
    technicians: 'Technicians',
    payments: 'Payments',
    reports: 'Reports',
    'assigned-jobs': 'Assigned Jobs',
    'customer-details': 'Customer Details',
    navigation: 'Navigation',
    'repair-report': 'Repair Report',
    status: 'Status',
  }

  useEffect(() => {
    if (!isAdmin || !session?.token) return

    getTechnicians(session.token)
      .then(setTechnicians)
      .catch((error) => setTechnicianMessage({ type: 'error', text: error.message }))
  }, [isAdmin, session?.token])

  async function handleAddTechnician(technician) {
    setTechnicianMessage(null)
    try {
      const response = await createTechnician(technician, session.token)
      setTechnicians((current) => [response.data, ...current])
      setTechnicianForm(initialTechnicianForm)
      setTechnicianMode('list')
      setTechnicianMessage({ type: 'success', text: response.message })
    } catch (error) {
      setTechnicianMessage({ type: 'error', text: error.message })
    }
  }

  async function handleUpdateTechnician(technician) {
    if (!selectedTechnician?.technicianId) return

    setTechnicianMessage(null)
    try {
      const response = await updateTechnician(selectedTechnician.technicianId, technician, session.token)
      setTechnicians((current) => current.map((item) => (
        item.technicianId === selectedTechnician.technicianId ? response.data : item
      )))
      setSelectedTechnician(response.data)
      setTechnicianForm(initialTechnicianForm)
      setTechnicianMode('view')
      setTechnicianMessage({ type: 'success', text: response.message })
    } catch (error) {
      setTechnicianMessage({ type: 'error', text: error.message })
    }
  }

  async function handleDeleteTechnician(technician) {
    if (!technician?.technicianId) return

    const confirmed = typeof globalThis.confirm === 'function'
      ? globalThis.confirm(`Delete technician ${getTechnicianName(technician)}?`)
      : true
    if (!confirmed) return

    setTechnicianMessage(null)
    try {
      const response = await deleteTechnician(technician.technicianId, session.token)
      setTechnicians((current) => current.filter((item) => item.technicianId !== technician.technicianId))
      setSelectedTechnician(null)
      setTechnicianMode('list')
      setTechnicianMessage({ type: 'success', text: response.message })
    } catch (error) {
      setTechnicianMessage({ type: 'error', text: error.message })
    }
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="logo">{isAdmin ? 'A' : 'T'}</div>
          <span>{isAdmin ? 'Admin' : 'Technician'}</span>
        </div>
        <nav className="menu">
          {modules.map((module) => (
            <button
              className={activeModule === module ? 'active' : ''}
              key={module}
              type="button"
              onClick={() => setActiveModule(module)}
            >
              {labels[module]}
            </button>
          ))}
        </nav>
        <button className="sidebar-logout" type="button" onClick={onLogout}>
          Logout
        </button>
      </aside>

      <main className="main">
        {message && <StatusMessage message={message} />}
        {technicianMessage && <StatusMessage message={technicianMessage} />}
        {isAdmin ? (
          <AdminModule
            module={activeModule}
            email={session.email}
            selectedTechnician={selectedTechnician}
            setSelectedTechnician={setSelectedTechnician}
            setTechnicianForm={setTechnicianForm}
            setTechnicianMode={setTechnicianMode}
            technicianForm={technicianForm}
            technicianMode={technicianMode}
            technicians={technicians}
            onAddTechnician={handleAddTechnician}
            onDeleteTechnician={handleDeleteTechnician}
            onUpdateTechnician={handleUpdateTechnician}
          />
        ) : (
          <TechnicianModule module={activeModule} technician={session.technician} email={session.email} />
        )}
      </main>
    </div>
  )
}

function AdminModule({
  module,
  email,
  selectedTechnician,
  setSelectedTechnician,
  setTechnicianForm,
  setTechnicianMode,
  technicianForm,
  technicianMode,
  technicians,
  onAddTechnician,
  onDeleteTechnician,
  onUpdateTechnician,
}) {
  if (module === 'repair-requests') {
    return (
      <>
        <PageHeader title="Repair Requests" copy="Repair Requests module design for the admin user." />
        <div className="card table-card">
          <h2>Incoming Repair Requests</h2>
          <table>
            <thead><tr><th>Ref</th><th>Customer</th><th>Device</th><th>Issue</th><th>Location</th><th>Status</th><th>Action</th></tr></thead>
            <tbody><tr><td>BK-20260609020000</td><td>Mary Escartin</td><td>iPhone</td><td>Screen Damage</td><td>General Trias</td><td><span className="badge pending">Pending</span></td><td><button className="btn table-action" type="button">Review</button></td></tr></tbody>
          </table>
        </div>
      </>
    )
  }

  if (module === 'assign-technician') {
    return (
      <>
        <PageHeader title="Assign Technician" copy="Assign Technician module design for the admin user." />
        <section className="grid-2">
          <div className="card">
            <h2>Assign Technician</h2>
            <label>Booking Reference</label><select><option>BK-20260609020000 - Mary Escartin - Screen Damage</option></select>
            <label>Available Technician</label>
            <select>
              {technicians.map((technician) => (
                <option key={technician.technicianId}>
                  {getTechnicianName(technician)} - {technician.area} - {formatTechnicianSchedule(technician)}
                </option>
              ))}
            </select>
            <label>Schedule</label><input type="datetime-local" />
            <label>Admin Notes</label><textarea placeholder="Bring iPhone LCD replacement..." />
            <div className="actions"><button className="btn" type="button">Assign Technician</button></div>
          </div>
          <div className="card">
            <h2>Request Preview</h2>
            <p><b>Customer:</b> Mary Escartin</p>
            <p><b>Device:</b> iPhone</p>
            <p><b>Issue:</b> Screen Damage</p>
            <p><b>Location:</b> General Trias</p>
          </div>
        </section>
      </>
    )
  }

  if (module === 'technicians') {
    return (
      <AdminTechniciansPage
        selectedTechnician={selectedTechnician}
        setSelectedTechnician={setSelectedTechnician}
        setTechnicianForm={setTechnicianForm}
        setTechnicianMode={setTechnicianMode}
        technicianForm={technicianForm}
        technicianMode={technicianMode}
        technicians={technicians}
        onAddTechnician={onAddTechnician}
        onDeleteTechnician={onDeleteTechnician}
        onUpdateTechnician={onUpdateTechnician}
      />
    )
  }

  if (module === 'payments') {
    return (
      <>
        <PageHeader title="Payments" copy="Payments module design for the admin user." />
        <div className="card table-card">
          <h2>Payment Monitoring</h2>
          <table>
            <thead><tr><th>Ref</th><th>Customer</th><th>Amount</th><th>Method</th><th>Status</th></tr></thead>
            <tbody><tr><td>BK-20260609020000</td><td>Mary Escartin</td><td>PHP 1,500.00</td><td>GCash</td><td><span className="badge completed">Paid</span></td></tr></tbody>
          </table>
        </div>
      </>
    )
  }

  if (module === 'reports') {
    return (
      <>
        <PageHeader title="Reports" copy="Reports module design for the admin user." />
        <section className="grid-2">
          <div className="card table-card"><h2>Repair Completion Reports</h2><table><thead><tr><th>Ref</th><th>Technician</th><th>Diagnosis</th><th>Rating</th></tr></thead><tbody><tr><td>BK-20260609020000</td><td>Tech Adrian</td><td>LCD screen damaged</td><td>5.0</td></tr></tbody></table></div>
          <div className="card"><h2>Report Analytics</h2><div className="chart">Repair Report Chart</div></div>
        </section>
      </>
    )
  }

  return (
    <>
      <PageHeader title="Dashboard" copy={`Dashboard module design for the admin user. Signed in as ${email || 'admin user'}.`} />
      <section className="grid-4 mb">
        <div className="card stat"><strong>48</strong><span>Total Bookings</span></div>
        <div className="card stat"><strong>12</strong><span>Pending Requests</span></div>
        <div className="card stat"><strong>8</strong><span>Available Technicians</span></div>
        <div className="card stat"><strong>PHP 76K</strong><span>Payments</span></div>
      </section>
      <section className="grid-2">
        <div className="card"><h2>Booking Analytics</h2><div className="chart">Monthly Booking Chart</div></div>
        <div className="card"><h2>System Overview</h2><div className="timeline"><div className="step"><h3>Review Requests</h3><p>Check customer booking details.</p></div><div className="step"><h3>Assign Technician</h3><p>Select an available technician.</p></div><div className="step"><h3>Monitor Completion</h3><p>Review reports, payments, and feedback.</p></div></div></div>
      </section>
    </>
  )
}

function AdminTechniciansPage({
  selectedTechnician,
  setSelectedTechnician,
  setTechnicianForm,
  setTechnicianMode,
  technicianForm,
  technicianMode,
  technicians,
  onAddTechnician,
  onDeleteTechnician,
  onUpdateTechnician,
}) {
  const isFormMode = technicianMode === 'add' || technicianMode === 'edit'

  function updateForm(event) {
    const { name, value } = event.target
    let nextValue = value

    if (name === 'contactNumber') {
      nextValue = value.replace(/\D/g, '').slice(0, 11)
    }

    if (name === 'firstName' || name === 'lastName') {
      nextValue = value.slice(0, 50)
    }

    setTechnicianForm((current) => ({ ...current, [name]: nextValue }))
  }

  function toggleAvailabilityDay(day) {
    setTechnicianForm((current) => {
      const selectedDays = getSelectedTechnicianDays(current.availableDays)
      const nextDays = selectedDays.includes(day)
        ? selectedDays.filter((selectedDay) => selectedDay !== day)
        : technicianAvailabilityDays.filter((availableDay) => selectedDays.includes(availableDay) || availableDay === day)

      return {
        ...current,
        availableDays: nextDays.join(', '),
      }
    })
  }

  function submitForm(event) {
    event.preventDefault()
    const requiredFields = [
      ['First name', technicianForm.firstName],
      ['Last name', technicianForm.lastName],
      ['Contact number', technicianForm.contactNumber],
      ['Area', technicianForm.area],
      ['Specialization', technicianForm.specialization],
      ['Available days', technicianForm.availableDays],
      ['Start time', technicianForm.availableStartTime],
      ['End time', technicianForm.availableEndTime],
    ]
    if (technicianMode === 'add') {
      requiredFields.unshift(['Email', technicianForm.email], ['Password', technicianForm.password])
    }

    const missingField = requiredFields.find(([, value]) => !String(value || '').trim())

    if (missingField) {
      alert(`${missingField[0]} is required.`)
      return
    }

    if (String(technicianForm.firstName).trim().length > 50) {
      alert('First name must be 50 characters or less.')
      return
    }

    if (String(technicianForm.lastName).trim().length > 50) {
      alert('Last name must be 50 characters or less.')
      return
    }

    if (!/^\d{11}$/.test(String(technicianForm.contactNumber).trim())) {
      alert('Contact number must be exactly 11 digits.')
      return
    }

    if (technicianForm.availableStartTime >= technicianForm.availableEndTime) {
      alert('Available end time must be later than start time.')
      return
    }

    if (technicianMode === 'edit') {
      onUpdateTechnician(technicianForm)
      return
    }

    onAddTechnician(technicianForm)
  }

  return (
    <>
      <section className="page-header booking-detail-header">
        <div>
          <h1>Technicians</h1>
          <p>Manage technician profiles and availability schedules for assignment.</p>
        </div>
        <button
          className="btn table-action"
          type="button"
          onClick={() => {
            setTechnicianForm(initialTechnicianForm)
            setSelectedTechnician(null)
            setTechnicianMode('add')
          }}
        >
          Add Technician
        </button>
      </section>

      {isFormMode && (
        <form className="card technician-form mb" onSubmit={submitForm}>
          <h2>{technicianMode === 'edit' ? 'Edit Technician' : 'Add Technician'}</h2>
          {technicianMode === 'add' && (
            <div className="form-row">
              <Field label="Email" name="email" type="email" value={technicianForm.email} onChange={updateForm} placeholder="technician@example.com" required />
              <Field label="Password" name="password" type="password" value={technicianForm.password} onChange={updateForm} placeholder="Temporary password" required />
            </div>
          )}
          <div className="form-row">
            <Field label="First Name" name="firstName" value={technicianForm.firstName} onChange={updateForm} maxLength="50" required />
            <Field label="Last Name" name="lastName" value={technicianForm.lastName} onChange={updateForm} maxLength="50" required />
          </div>
          <div className="form-row">
            <Field
              label="Contact Number"
              name="contactNumber"
              value={technicianForm.contactNumber}
              onChange={updateForm}
              inputMode="numeric"
              minLength="11"
              maxLength="11"
              pattern="[0-9]{11}"
              placeholder="09171234567"
              required
            />
            <Field label="Area" name="area" value={technicianForm.area} onChange={updateForm} placeholder="General Trias" required />
          </div>
          <Field label="Specialization" name="specialization" value={technicianForm.specialization} onChange={updateForm} placeholder="Screen Repair" required />
          <input name="availabilityStatus" type="hidden" value={technicianForm.availabilityStatus || 'AVAILABLE'} readOnly />

          <section className="weekly-availability agency-hours" aria-labelledby="weekly-availability-title">
            <h3 id="weekly-availability-title">Technician Hours Details</h3>
            <div className="agency-hours-table" role="table" aria-label="Technician weekly availability">
              <div className="agency-hours-head" role="row">
                <span role="columnheader">Day</span>
                <span role="columnheader">Is On Duty?</span>
                <span role="columnheader">Opening Time</span>
                <span role="columnheader">Closing Time</span>
              </div>
              {technicianAvailabilityDays.map((day) => {
                const checked = getSelectedTechnicianDays(technicianForm.availableDays).includes(day)
                const dayId = day.toLowerCase()

                return (
                  <div className="agency-hours-row" key={day} role="row">
                    <span className="agency-day" role="cell">{day}</span>
                    <label className="agency-open-check" htmlFor={`${dayId}-is-open`} role="cell">
                      <input id={`${dayId}-is-open`} type="checkbox" checked={checked} onChange={() => toggleAvailabilityDay(day)} />
                    </label>
                    <div role="cell">
                      <input
                        aria-label={`${day} opening time`}
                        disabled={!checked}
                        name="availableStartTime"
                        onChange={updateForm}
                        required={checked}
                        type="time"
                        value={checked ? technicianForm.availableStartTime : ''}
                      />
                    </div>
                    <div role="cell">
                      <input
                        aria-label={`${day} closing time`}
                        disabled={!checked}
                        name="availableEndTime"
                        onChange={updateForm}
                        required={checked}
                        type="time"
                        value={checked ? technicianForm.availableEndTime : ''}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
            <input name="availableDays" type="hidden" value={technicianForm.availableDays} required readOnly />
          </section>

          <div className="actions">
            <button className="btn" type="submit">{technicianMode === 'edit' ? 'Update Technician' : 'Save Technician'}</button>
            <button className="btn btn-light" type="button" onClick={() => setTechnicianMode('list')}>Cancel</button>
          </div>
        </form>
      )}

      {technicianMode === 'view' && selectedTechnician ? (
        <section className="card booking-detail-card mb">
          <div className="booking-detail-title">
            <div>
              <h2>Technician Details</h2>
              <p>Review technician profile and current availability.</p>
            </div>
            <button className="btn btn-light table-action" type="button" onClick={() => setTechnicianMode('list')}>Back to Technicians</button>
          </div>
          <DetailRow label="Name" value={getTechnicianName(selectedTechnician)} />
          <DetailRow label="Contact" value={selectedTechnician.contactNumber} />
          <DetailRow label="Area" value={selectedTechnician.area} />
          <DetailRow label="Specialization" value={selectedTechnician.specialization} />
          <DetailRow label="Schedule" value={formatTechnicianSchedule(selectedTechnician)} />
        </section>
      ) : (
        <div className="card table-card">
          <h2>Technician List</h2>
          <table>
            <thead><tr><th>Name</th><th>Area</th><th>Specialization</th><th>Available Schedule</th><th>Action</th></tr></thead>
            <tbody>
              {technicians.map((technician) => (
                <tr key={technician.technicianId}>
                  <td>
                    <button
                      className="reference-link"
                      type="button"
                      onClick={() => { setSelectedTechnician(technician); setTechnicianMode('view') }}
                    >
                      {getTechnicianName(technician)}
                    </button>
                  </td>
                  <td>{technician.area}</td>
                  <td>{technician.specialization}</td>
                  <td>{formatTechnicianSchedule(technician)}</td>
                  <td className="table-actions">
                    <button
                      aria-label={`Edit technician ${getTechnicianName(technician)}`}
                      className="icon-action"
                      title="Edit technician"
                      type="button"
                      onClick={() => { setSelectedTechnician(technician); setTechnicianForm(technicianToForm(technician)); setTechnicianMode('edit') }}
                    >
                      ✎
                    </button>
                    <button
                      aria-label={`Delete technician ${getTechnicianName(technician)}`}
                      className="icon-action danger"
                      title="Delete technician"
                      type="button"
                      onClick={() => onDeleteTechnician(technician)}
                    >
                      ×
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}

function getTechnicianName(technician) {
  return [technician.firstName, technician.lastName].filter(Boolean).join(' ')
}

function formatTechnicianSchedule(technician) {
  return `${technician.availableDays || 'No days set'} ${technician.availableStartTime || '--:--'}-${technician.availableEndTime || '--:--'}`
}

function getSelectedTechnicianDays(value) {
  return String(value || '')
    .split(',')
    .map((day) => day.trim())
    .filter(Boolean)
}

function technicianToForm(technician) {
  return {
    ...initialTechnicianForm,
    ...technician,
    availabilityStatus: technician.availabilityStatus || 'AVAILABLE',
    availableStartTime: technician.availableStartTime ? String(technician.availableStartTime).slice(0, 5) : '',
    availableEndTime: technician.availableEndTime ? String(technician.availableEndTime).slice(0, 5) : '',
  }
}

function TechnicianModule({ module, technician, email }) {
  if (module === 'assigned-jobs') {
    return (
      <>
        <PageHeader title="Assigned Jobs" copy="Assigned Jobs module design for the technician user." />
        <div className="card table-card"><h2>Assigned Jobs</h2><table><thead><tr><th>Ref</th><th>Customer</th><th>Issue</th><th>Schedule</th><th>Location</th><th>Status</th></tr></thead><tbody><tr><td>BK-20260609020000</td><td>Mary Escartin</td><td>Screen Damage</td><td>June 9, 2026 - 2:00 PM</td><td>General Trias</td><td><span className="badge assigned">Assigned</span></td></tr></tbody></table></div>
      </>
    )
  }

  if (module === 'customer-details') {
    return (
      <>
        <PageHeader title="Customer Details" copy="Customer Details module design for the technician user." />
        <section className="grid-2">
          <div className="card"><h2>Customer Details</h2><p><b>Name:</b> Mary Escartin</p><p><b>Contact:</b> 09XX-XXX-XXXX</p><p><b>Address:</b> General Trias, Cavite</p><p><b>Device:</b> iPhone</p><p><b>Issue:</b> Cracked screen and touch not responding.</p></div>
          <div className="card"><h2>Uploaded Photo</h2><div className="upload">Phone damage photo</div></div>
        </section>
      </>
    )
  }

  if (module === 'navigation') {
    return (
      <>
        <PageHeader title="Navigation" copy="Navigation module design for the technician user." />
        <section className="grid-2">
          <div className="card"><h2>Navigation Details</h2><p><b>Customer:</b> Mary Escartin</p><p><b>Destination:</b> General Trias, Cavite</p><p><b>Schedule:</b> June 9, 2026 - 2:00 PM</p></div>
          <GoogleMapPreview title="Technician Route" bookingForm={{ fullAddress: 'General Trias, Cavite' }} />
        </section>
      </>
    )
  }

  if (module === 'repair-report') {
    return (
      <>
        <PageHeader title="Repair Report" copy="Repair Report module design for the technician user." />
        <div className="card"><h2>Repair Report Form</h2><div className="grid-2 compact-grid"><div><label>Diagnosis</label><textarea placeholder="LCD screen damaged..." /></div><div><label>Repair Notes</label><textarea placeholder="Replaced LCD and tested touch response..." /></div></div><div className="grid-2 compact-grid"><Field label="Parts Replaced" name="partsReplaced" placeholder="LCD Screen" /><Field label="Service Cost" name="serviceCost" placeholder="PHP 1,500.00" /></div><div className="actions"><button className="btn" type="button">Submit Report</button></div></div>
      </>
    )
  }

  if (module === 'status') {
    return (
      <>
        <PageHeader title="Status" copy="Status module design for the technician user." />
        <section className="grid-2">
          <div className="card"><h2>Update Job Status</h2><label>Booking Reference</label><select><option>BK-20260609020000</option></select><label>Status</label><select><option>Assigned</option><option>On the Way</option><option>In Progress</option><option>Completed</option><option>Needs Follow-up</option></select><div className="actions"><button className="btn" type="button">Update Status</button></div></div>
          <div className="card"><h2>Status Timeline</h2><div className="timeline"><div className="step"><h3>Assigned</h3><p>Job assigned by admin.</p></div><div className="step"><h3>Home Repair</h3><p>Diagnosis and repair are performed.</p></div><div className="step"><h3>Completed</h3><p>Report submitted to admin.</p></div></div></div>
        </section>
      </>
    )
  }

  return (
    <>
      <PageHeader title="Dashboard" copy={`Dashboard module design for the technician user. Signed in as ${technician?.firstName || email || 'technician user'}.`} />
      <section className="grid-4 mb">
        <div className="card stat"><strong>6</strong><span>Assigned Jobs</span></div>
        <div className="card stat"><strong>2</strong><span>Today</span></div>
        <div className="card stat"><strong>4.9</strong><span>Rating</span></div>
        <div className="card stat"><strong>1</strong><span>In Progress</span></div>
      </section>
      <section className="grid-2">
        <div className="card"><h2>Current Job</h2><p><b>Customer:</b> Mary Escartin</p><p><b>Issue:</b> Screen Damage</p><p><b>Location:</b> General Trias</p><p><b>Status:</b> <span className="badge assigned">Assigned</span></p></div>
        <GoogleMapPreview title="Route Preview" bookingForm={{ fullAddress: 'General Trias, Cavite' }} />
      </section>
    </>
  )
}

function PageHeader({ title, copy }) {
  return (
    <section className="page-header">
      <h1>{title}</h1>
      <p>{copy}</p>
    </section>
  )
}

function CustomerDashboard({ customerName, bookings }) {
  const currentBooking = bookings[0]

  return (
    <>
      <section className="page-header">
        <h1>Dashboard</h1>
        <p>Welcome, {customerName}. Dashboard module design for the customer user.</p>
      </section>

      <section className="grid-4 mb">
        <div className="card stat"><strong>{bookings.length}</strong><span>Total Bookings</span></div>
        <div className="card stat"><strong>{bookings.filter((booking) => booking.bookingStatus === 'PENDING').length}</strong><span>Pending</span></div>
        <div className="card stat"><strong>{bookings.filter((booking) => booking.bookingStatus === 'ASSIGNED').length}</strong><span>Assigned</span></div>
        <div className="card stat"><strong>5.0</strong><span>Rating Given</span></div>
      </section>

      <section className="grid-2">
        <div className="card">
          <h2>Current Booking</h2>
          {currentBooking ? (
            <>
              <p><b>Reference:</b> {currentBooking.bookingReference}</p>
              <p><b>Service:</b> {currentBooking.repairCategory}</p>
              <p><b>Schedule:</b> {currentBooking.preferredDate} - {currentBooking.preferredTime}</p>
              <p><b>Status:</b> <span className={`badge ${statusClass(currentBooking.bookingStatus)}`}>{currentBooking.bookingStatus}</span></p>
            </>
          ) : (
            <p>No current booking yet. Create a repair request to start tracking progress.</p>
          )}
        </div>
        <div className="card">
          <h2>Booking Progress</h2>
          <div className="timeline">
            <div className="step"><h3>Booking Submitted</h3><p>Customer submitted repair request.</p></div>
            <div className="step"><h3>Technician Assignment</h3><p>Admin assigns an available technician.</p></div>
            <div className="step"><h3>Home Repair</h3><p>Technician performs diagnosis and repair.</p></div>
          </div>
        </div>
      </section>
    </>
  )
}

function BookRepairPage({
  bookingForm,
  customer,
  loading,
  locationLoading,
  locationSuggestions,
  mode = 'create',
  onCancel,
  onChange,
  onClear,
  onSearchLocation,
  onSelectLocation,
  onSubmit,
}) {
  const isEdit = mode === 'edit'

  return (
    <>
      <section className="page-header">
        <h1>{isEdit ? 'Edit Booking' : 'Book Repair'}</h1>
        <p>{isEdit ? 'Update repair details and confirm the pinned customer location.' : 'Fill out repair details and pin the customer home service location before submitting.'}</p>
      </section>

      <section className="booking-details-layout">
        <form className="booking-card booking-form" onSubmit={onSubmit}>
          <h2>{isEdit ? 'Update Booking' : 'Create Booking'}</h2>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="deviceBrand">Device Type</label>
              <select id="deviceBrand" name="deviceBrand" value={bookingForm.deviceBrand} onChange={onChange} required>
                <option value="">Select device</option>
                <option value="Vivo">Vivo</option>
                <option value="Samsung">Samsung</option>
                <option value="iPhone">iPhone</option>
                <option value="Oppo">Oppo</option>
                <option value="Xiaomi">Xiaomi</option>
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="deviceModel">Device Model</label>
              <input
                id="deviceModel"
                name="deviceModel"
                value={bookingForm.deviceModel}
                onChange={onChange}
                placeholder="iPhone 13"
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="repairCategory">Repair Issue</label>
            <select id="repairCategory" name="repairCategory" value={bookingForm.repairCategory} onChange={onChange} required>
              <option value="SCREEN_REPAIR">Screen Damage</option>
              <option value="BATTERY_REPLACEMENT">Battery Issue</option>
              <option value="CHARGING_PORT">Charging Port Issue</option>
              <option value="SOFTWARE_ISSUE">Software Problem</option>
              <option value="WATER_DAMAGE">Water Damage</option>
            </select>
          </div>

          <div className="form-group full">
            <label htmlFor="issueDescription">Issue Description</label>
            <textarea
              id="issueDescription"
              name="issueDescription"
              value={bookingForm.issueDescription}
              onChange={onChange}
              placeholder="Describe your phone problem..."
              required
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="preferredDate">Date</label>
              <input id="preferredDate" name="preferredDate" type="date" value={bookingForm.preferredDate} onChange={onChange} required />
            </div>
            <div className="form-group">
              <label htmlFor="preferredTime">Time</label>
              <input id="preferredTime" name="preferredTime" type="time" value={bookingForm.preferredTime} onChange={onChange} required />
            </div>
          </div>

          <section className="location-section">
            <div className="location-left">
              <h3>Google Maps Pinned Location</h3>
              <div className="form-group">
                <label htmlFor="fullAddress">Complete Address</label>
                <input
                  id="fullAddress"
                  name="fullAddress"
                  value={bookingForm.fullAddress}
                  onChange={onChange}
                  placeholder="Enter house number, street, barangay, city, and province"
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="mapSearch">Pinned Location / Google Map Search</label>
                <input
                id="mapSearch"
                name="mapSearch"
                value={bookingForm.mapSearch}
                onChange={onChange}
                placeholder="Search place, landmark, or paste lat,lng"
                required
              />
              </div>
              <input name="pinnedLocation" type="hidden" value={bookingForm.pinnedLocation} readOnly />
              <input name="latitude" type="hidden" value={bookingForm.latitude} readOnly />
              <input name="longitude" type="hidden" value={bookingForm.longitude} readOnly />

              <button className="btn secondary-btn" type="button" disabled={locationLoading} onClick={onSearchLocation}>
                {locationLoading ? 'Searching Location...' : 'Search Location'}
              </button>

              {bookingForm.latitude && bookingForm.longitude && (
                <p className="location-found">
                  Location selected and coordinates are ready to save.
                </p>
              )}

              {locationSuggestions.length > 0 && (
                <div className="location-suggestions">
                  <h3>Suggested Locations</h3>
                  {locationSuggestions.map((location) => (
                    <button
                      className={bookingForm.latitude === location.latitude && bookingForm.longitude === location.longitude ? 'selected' : ''}
                      key={`${location.latitude}-${location.longitude}-${location.address}`}
                      type="button"
                      onClick={() => onSelectLocation(location)}
                    >
                      {location.address}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="map-preview">
              <GoogleMapPreview
                title="Map Preview"
                bookingForm={bookingForm}
                customer={customer}
                useAddressFallback={false}
              />
            </div>
          </section>

          <div className="form-actions">
            <button className="btn submit-btn" type="submit" disabled={loading}>
              {loading ? (isEdit ? 'Updating...' : 'Submitting...') : (isEdit ? 'Update Booking' : 'Submit Booking')}
            </button>
            {isEdit ? (
              <button className="btn light-btn" type="button" onClick={onCancel}>Cancel</button>
            ) : (
              <button className="btn light-btn" type="button" onClick={onClear}>Clear Form</button>
            )}
          </div>
        </form>
      </section>
    </>
  )
}

function GoogleMapPreview({ title, bookingForm, customer, useAddressFallback = true }) {
  const embedUrl = getGoogleMapsEmbedUrl(bookingForm, customer, useAddressFallback)
  const searchUrl = getGoogleMapsSearchUrl(bookingForm, customer, useAddressFallback)

  return (
    <div className="map-card">
      <div className="map-header">
        <div>
          <h2>{title}</h2>
          <p>Pin Customer Location with Google Maps.</p>
        </div>
        <a className="btn btn-light map-link" href={searchUrl} target="_blank" rel="noreferrer">
          Open Map
        </a>
      </div>
      <iframe
        className="google-map"
        src={embedUrl}
        title="Google Maps customer location pin"
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
      />
    </div>
  )
}

function MyBookingsPage({ bookings, onDeleteBooking, onEditBooking, onViewBooking }) {
  const sortedBookings = [...bookings].sort(compareBookingsByPreferredSchedule)

  return (
    <>
      <section className="page-header">
        <h1>My Bookings</h1>
        <p>My Bookings module design for the customer user.</p>
      </section>

      <div className="card table-card">
        <h2>My Bookings</h2>
        <table>
          <thead><tr><th>Reference</th><th>Service</th><th>Date and Time</th><th>Technician</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            {sortedBookings.length === 0 ? (
              <tr><td colSpan="6">No bookings found yet.</td></tr>
            ) : sortedBookings.map((booking) => (
              <tr key={booking.bookingId}>
                <td>
                  <button
                    className="reference-link"
                    type="button"
                    onClick={() => onViewBooking(booking)}
                  >
                    {booking.bookingReference}
                  </button>
                </td>
                <td>{formatServiceName(booking.repairCategory)}</td>
                <td>{formatPreferredSchedule(booking)}</td>
                <td>Pending</td>
                <td><span className={`badge ${statusClass(booking.bookingStatus)}`}>{booking.bookingStatus}</span></td>
                <td className="table-actions">
                  <button
                    aria-label={`Edit booking ${booking.bookingReference}`}
                    className="icon-action"
                    title="Edit booking"
                    type="button"
                    onClick={() => onEditBooking(booking)}
                  >
                    ✎
                  </button>
                  <button
                    aria-label={`Delete booking ${booking.bookingReference}`}
                    className="icon-action danger"
                    title="Delete booking"
                    type="button"
                    onClick={() => onDeleteBooking(booking)}
                  >
                    ×
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}

function compareBookingsByPreferredSchedule(first, second) {
  const firstTime = getPreferredScheduleTime(first)
  const secondTime = getPreferredScheduleTime(second)

  return secondTime - firstTime
}

function getPreferredScheduleTime(booking) {
  const preferredDate = booking?.preferredDate || ''
  const preferredTime = booking?.preferredTime || '00:00:00'
  const normalizedTime = String(preferredTime).length === 5
    ? `${preferredTime}:00`
    : preferredTime
  const timestamp = Date.parse(`${preferredDate}T${normalizedTime}`)

  return Number.isFinite(timestamp) ? timestamp : 0
}

function formatPreferredSchedule(booking) {
  const date = booking?.preferredDate || 'Not set'
  const time = booking?.preferredTime ? String(booking.preferredTime).slice(0, 5) : 'Not set'
  return `${date} ${time}`
}

function formatServiceName(value) {
  return String(value || '')
    .toLowerCase()
    .split('_')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

function BookingDetailsPage({ booking, onBack }) {
  if (!booking) {
    return (
      <>
        <section className="page-header booking-detail-header">
          <div>
            <h1>Booking Details</h1>
            <p>Select a booking from My Bookings to view full details.</p>
          </div>
          <button className="btn btn-light table-action" type="button" onClick={onBack}>
            Back to My Bookings
          </button>
        </section>

        <div className="card">
          <p>No booking selected.</p>
        </div>
      </>
    )
  }

  const mapBooking = {
    latitude: booking.latitude,
    longitude: booking.longitude,
    fullAddress: booking.fullAddress,
  }

  return (
    <>
      <section className="page-header booking-detail-header">
        <div>
          <h1>Booking Details</h1>
          <p>Full repair request information for {booking.bookingReference || 'selected booking'}.</p>
        </div>
        <button className="btn btn-light table-action" type="button" onClick={onBack}>
          Back to My Bookings
        </button>
      </section>

      <section className="grid-2">
        <div className="card booking-detail-card">
          <h2>Repair Request</h2>
          <DetailRow label="Reference" value={booking.bookingReference} />
          <DetailRow label="Status" value={<span className={`badge ${statusClass(booking.bookingStatus)}`}>{booking.bookingStatus || 'PENDING'}</span>} />
          <DetailRow label="Device Type" value={booking.deviceBrand} />
          <DetailRow label="Device Model" value={booking.deviceModel} />
          <DetailRow label="Repair Issue" value={formatServiceName(booking.repairCategory)} />
          <DetailRow label="Issue Description" value={booking.issueDescription} />
        </div>

        <div className="card booking-detail-card">
          <h2>Schedule and Location</h2>
          <DetailRow label="Preferred Date" value={booking.preferredDate} />
          <DetailRow label="Preferred Time" value={booking.preferredTime} />
          <DetailRow label="Complete Address" value={booking.fullAddress} />
          <DetailRow label="Technician" value={booking.technicianName || 'Pending assignment'} />
          <DetailRow label="Created At" value={formatDateTime(booking.createdAt)} />
          <DetailRow label="Updated At" value={formatDateTime(booking.updatedAt)} />
        </div>
      </section>

      <section className="card booking-detail-map">
        <GoogleMapPreview
          title="Pinned Location"
          bookingForm={mapBooking}
          useAddressFallback
        />
      </section>
    </>
  )
}

function DetailRow({ label, value }) {
  return (
    <div className="detail-row">
      <span>{label}</span>
      <strong>{value || 'Not provided'}</strong>
    </div>
  )
}

function formatDateTime(value) {
  if (!value) return ''
  return String(value).replace('T', ' ')
}

function PaymentPage() {
  return (
    <>
      <section className="page-header">
        <h1>Payment</h1>
        <p>Payment module design for the customer user.</p>
      </section>

      <section className="grid-2">
        <div className="card">
          <h2>Payment Summary</h2>
          <p><b>Reference:</b> BK-20260609020000</p>
          <p><b>Repair Service:</b> Screen Replacement</p>
          <p><b>Parts:</b> PHP 1,000.00</p>
          <p><b>Labor Fee:</b> PHP 500.00</p>
          <h2 className="total-text">Total: PHP 1,500.00</h2>
        </div>
        <div className="card">
          <h2>Payment Method</h2>
          <label className="radio-label"><input type="radio" name="payment" /> Cash</label>
          <label className="radio-label"><input type="radio" name="payment" /> GCash</label>
          <label className="radio-label"><input type="radio" name="payment" /> Bank Transfer</label>
          <div className="actions"><button className="btn" type="button">Confirm Payment</button></div>
        </div>
      </section>
    </>
  )
}

function FeedbackPage() {
  return (
    <>
      <section className="page-header">
        <h1>Feedback</h1>
        <p>Feedback module design for the customer user.</p>
      </section>

      <section className="grid-2">
        <div className="card">
          <h2>Rating and Feedback</h2>
          <p>Rate the completed repair service.</p>
          <div className="stars">★★★★★</div>
          <textarea placeholder="Write your feedback..." />
          <div className="actions"><button className="btn" type="button">Submit Feedback</button></div>
        </div>
        <div className="card">
          <h2>Feedback History</h2>
          <p><b>Service:</b> Battery Replacement</p>
          <p><b>Technician:</b> Tech Adrian</p>
          <p><b>Rating:</b> ★★★★★</p>
          <p>Fast and professional service.</p>
        </div>
      </section>
    </>
  )
}

function ProfilePage({ customer, email, customerName }) {
  return (
    <>
      <section className="page-header">
        <h1>Profile</h1>
        <p>Profile module design for the customer user.</p>
      </section>

      <section className="grid-2">
        <div className="card profile">
          <div className="avatar">C</div>
          <div>
            <h2>Customer Profile</h2>
            <p>{customerName}</p>
          </div>
        </div>
        <div className="card">
          <h2>Account Information</h2>
          <Field label="Full Name" name="profileName" value={customerName} readOnly />
          <Field label="Email" name="profileEmail" value={email || ''} readOnly />
          <Field label="Contact Number" name="profileContact" value={customer?.contactNumber || ''} readOnly />
          <Field label="Address" name="profileAddress" value={customer?.address || ''} readOnly />
          <div className="actions"><button className="btn" type="button">Save Profile</button></div>
        </div>
      </section>
    </>
  )
}

function statusClass(status) {
  const normalized = String(status || '').toLowerCase()

  if (normalized === 'completed') return 'completed'
  if (normalized === 'assigned') return 'assigned'
  if (normalized === 'in_progress') return 'progress'
  if (normalized === 'cancelled') return 'cancelled'
  return 'pending'
}

function AuthIntro({ view }) {
  const isRegister = view === 'register'
  const isVerify = view === 'verify'
  const isForgot = view === 'forgot'
  const isReset = view === 'reset-otp'
  const isAdmin = view === 'admin-login'
  const isTechnician = view === 'technician-login'

  return (
    <section className="left-panel">
      <div className="logo-box">{isAdmin ? 'A' : isTechnician ? 'T' : 'C'}</div>
      <h1>
        {isAdmin
          ? 'Manage bookings and technician assignment.'
          : isTechnician
            ? 'Manage assigned repair jobs.'
            : isReset
          ? 'Input your reset OTP.'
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
          ? 'Use the OTP from your email to set a new password and return to your account.'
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

function Field({ label, name, type = 'text', ...props }) {
  return (
    <div>
      <label htmlFor={name}>{label}</label>
      <input id={name} name={name} type={type} {...props} />
    </div>
  )
}

function StatusMessage({ message }) {
  return <div className={`status-message ${message.type}`}>{message.text}</div>
}

function ActionModal({ modal, onClose }) {
  return (
    <div className="modal-backdrop" role="presentation">
      <section
        aria-labelledby="action-modal-title"
        aria-modal="true"
        className={`action-modal ${modal.type}`}
        role="dialog"
      >
        <div className="modal-icon" aria-hidden="true">
          {modal.type === 'success' ? 'OK' : '!'}
        </div>
        <h2 id="action-modal-title">{modal.title}</h2>
        <p>{modal.text}</p>
        <button className="btn" type="button" onClick={onClose}>
          OK
        </button>
      </section>
    </div>
  )
}

export default App
