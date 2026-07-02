import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  changeTemporaryPassword,
  createBooking,
  createFeedback,
  deleteBooking,
  forgotCustomerPassword,
  getCustomerBookings,
  getCustomerFeedbacks,
  isUnauthorizedError,
  loginAdmin,
  loginCustomer,
  loginTechnician,
  registerCustomer,
  resetCustomerPassword,
  searchLocationSuggestions,
  updateBooking,
  updateCustomerProfile,
  verifyCustomerOtp,
} from './api'
import { clearBookingFields, getEmptyBookingForm } from './bookingForm'
import 'mapbox-gl/dist/mapbox-gl.css'
import './App.css'
import { LandingPage, StaffLandingPage } from './modules/public/PublicScreens'
import { CustomerAuthPage } from './modules/auth/CustomerAuthPage'
import { StaffAuthPage } from './modules/auth/StaffAuthPage'
import { ActionModal, ForcePasswordChangeModal } from './modules/shared/SharedUi'
import { CustomerShell } from './modules/customer/CustomerShell'
import { RoleDashboard } from './modules/staff/StaffScreens'
import {
  initialForcePasswordForm,
  initialForgotForm,
  initialLoginForm,
  initialRegisterForm,
  initialResetForm,
  initialRoleLoginForms,
} from './stores/authStore'
import {
  buildBookingPayload,
  bookingToForm,
  getMapboxSearchUrl,
  initialFeedbackForm,
  isPendingBooking,
  parsePinnedLocationCoordinates,
  prepareBookingForSubmit,
} from './stores/customerBookingStore'
import {
  customerToProfileForm,
  getCustomerInitials,
  getCustomerName,
  getInitialView,
  getPublicEntryView,
  getSessionExpiryDelay,
  getSessionRole,
  getStoredSessionState,
  isExpectedRole,
  isSessionExpired,
  sessionExpiredModal,
} from './stores/sessionStore'

const OTP_CODE_PATTERN = /^\d{6}$/
const PASSWORD_REQUIREMENT_MESSAGE = 'Password must be at least 8 characters and include uppercase, lowercase, number, and special character.'

function normalizeOtpCode(value) {
  return value.replace(/\D/g, '').slice(0, 6)
}

function getPasswordRequirementError(password) {
  if (password.length < 8) return PASSWORD_REQUIREMENT_MESSAGE
  if (!/[A-Z]/.test(password)) return PASSWORD_REQUIREMENT_MESSAGE
  if (!/[a-z]/.test(password)) return PASSWORD_REQUIREMENT_MESSAGE
  if (!/\d/.test(password)) return PASSWORD_REQUIREMENT_MESSAGE
  if (!/[^A-Za-z0-9\s]/.test(password)) return PASSWORD_REQUIREMENT_MESSAGE

  return ''
}

function App({ initialView, initialModule, initialPath, initialBookings = [], initialTechnicians = [], initialTechnicianMode, initialConfirmationModal = null, initialActionModal = null, initialFeedbackLoadError = '' } = {}) {
  const [storedSessionState] = useState(getStoredSessionState)
  const [session, setSession] = useState(storedSessionState.session)
  const [view, setView] = useState(() => getInitialView(initialView, session, initialPath))
  const [loginForm, setLoginForm] = useState(initialLoginForm)
  const [roleLoginForms, setRoleLoginForms] = useState(initialRoleLoginForms)
  const [registerForm, setRegisterForm] = useState(initialRegisterForm)
  const [forgotForm, setForgotForm] = useState(initialForgotForm)
  const [resetForm, setResetForm] = useState(initialResetForm)
  const [forcePasswordForm, setForcePasswordForm] = useState(initialForcePasswordForm)
  const [forcePasswordError, setForcePasswordError] = useState('')
  const [feedbackForm, setFeedbackForm] = useState(initialFeedbackForm)
  const [feedbacks, setFeedbacks] = useState([])
  const [feedbackLoadError, setFeedbackLoadError] = useState(initialFeedbackLoadError)
  const [profileForm, setProfileForm] = useState(() => customerToProfileForm(storedSessionState.session?.customer))
  const [bookingForm, setBookingForm] = useState(getEmptyBookingForm)
  const [pendingVerification, setPendingVerification] = useState(null)
  const [otpCode, setOtpCode] = useState('')
  const [bookings, setBookings] = useState(initialBookings)
  const [selectedBooking, setSelectedBooking] = useState(initialBookings[0] || null)
  const [activeModule, setActiveModule] = useState(initialModule || 'dashboard')
  const [message, setMessage] = useState(null)
  const [actionModal, setActionModal] = useState(initialActionModal || (storedSessionState.expired ? sessionExpiredModal : null))
  const [loading, setLoading] = useState(false)
  const [locationLoading, setLocationLoading] = useState(false)
  const [locationSuggestions, setLocationSuggestions] = useState([])

  const customer = session?.customer
  const token = session?.token
  const sessionRole = getSessionRole(session)

  const customerName = useMemo(() => {
    return getCustomerName(customer)
  }, [customer])
  const customerInitials = useMemo(() => getCustomerInitials(customerName), [customerName])

  const resetSessionState = useCallback(() => {
    setSession(null)
    setBookings([])
    setSelectedBooking(null)
    setFeedbacks([])
    setFeedbackForm(initialFeedbackForm)
    setFeedbackLoadError('')
    setLoginForm(initialLoginForm)
    setRoleLoginForms(initialRoleLoginForms)
    setView(getPublicEntryView())
  }, [])

  const handleExpiredSession = useCallback(() => {
    resetSessionState()
    setActionModal(sessionExpiredModal)
  }, [resetSessionState])

  const handleAuthenticatedError = useCallback((error) => {
    if (!isUnauthorizedError(error)) return false

    handleExpiredSession()
    return true
  }, [handleExpiredSession])

  useEffect(() => {
    if (session) {
      localStorage.setItem('hsr.customer.session', JSON.stringify(session))
      return
    }

    localStorage.removeItem('hsr.customer.session')
  }, [session])

  useEffect(() => {
    if (!session) return undefined

    if (isSessionExpired(session)) {
      const expiredTimer = globalThis.setTimeout(handleExpiredSession, 0)
      return () => globalThis.clearTimeout(expiredTimer)
    }

    const expiryDelay = getSessionExpiryDelay(session)
    if (expiryDelay === null) return undefined

    const expiryTimer = globalThis.setTimeout(handleExpiredSession, expiryDelay)
    return () => globalThis.clearTimeout(expiryTimer)
  }, [activeModule, handleExpiredSession, session, view])

  useEffect(() => {
    if (!token || !customer?.customerId || sessionRole !== 'CUSTOMER') return

    getCustomerBookings(customer.customerId, token)
      .then(setBookings)
      .catch((error) => {
        if (handleAuthenticatedError(error)) return
        setMessage({ type: 'error', text: error.message })
      })
  }, [customer?.customerId, handleAuthenticatedError, sessionRole, token])

  useEffect(() => {
    if (activeModule !== 'feedback' || !token || !customer?.customerId || sessionRole !== 'CUSTOMER') return

    getCustomerFeedbacks(customer.customerId, token)
      .then((items) => {
        setFeedbacks(items)
        setFeedbackLoadError('')
      })
      .catch((error) => {
        if (handleAuthenticatedError(error)) return
        setFeedbackLoadError(error.message)
      })
  }, [activeModule, customer?.customerId, handleAuthenticatedError, sessionRole, token])

  function updateForm(setter) {
    return (event) => {
      const { name, value } = event.target
      let nextValue = value

      if (name === 'contactNumber') {
        nextValue = value.replace(/\D/g, '').slice(0, 11)
      } else if (name === 'otpCode') {
        nextValue = normalizeOtpCode(value)
      }

      setter((current) => ({ ...current, [name]: nextValue }))
    }
  }

  function updateBookingForm(event) {
    const { name, value } = event.target
    setBookingForm((current) => {
      if (name === 'mapSearch') {
        const coordinates = parsePinnedLocationCoordinates(value)
        const pinnedLocation = coordinates
          ? getMapboxSearchUrl({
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

  function showAuthModal(type, title, text) {
    setActionModal({ type, title, text })
  }

  async function handleLogin(event) {
    event.preventDefault()
    setMessage(null)
    setActionModal(null)
    setLoading(true)

    try {
      const response = await loginCustomer(loginForm)
      if (!isExpectedRole(response.data, 'CUSTOMER')) {
        throw new Error('This login page is only for customer accounts.')
      }
      setSession(response.data)
      setProfileForm(customerToProfileForm(response.data.customer))
      setView('dashboard')
    } catch (error) {
      showAuthModal('error', 'Login Error', error.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleRoleLogin(event, role) {
    event.preventDefault()
    setMessage(null)
    setActionModal(null)
    setLoading(true)

    const expectedRole = role.toUpperCase()
    const login = role === 'admin' ? loginAdmin : loginTechnician

    try {
      const response = await login(roleLoginForms[role])
      if (!isExpectedRole(response.data, expectedRole)) {
        throw new Error(`This login page is only for ${role} accounts.`)
      }
      const nextSession = { ...response.data, activeRole: expectedRole }
      setSession(nextSession)
      setForcePasswordForm(initialForcePasswordForm)
      setForcePasswordError('')
      setView(nextSession.forcePasswordChange && expectedRole === 'TECHNICIAN' ? 'technician-login' : 'dashboard')
    } catch (error) {
      showAuthModal('error', 'Login Error', error.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleForceTechnicianPasswordChange(event) {
    event.preventDefault()
    setForcePasswordError('')

    if (forcePasswordForm.newPassword !== forcePasswordForm.confirmPassword) {
      setForcePasswordError('Passwords do not match.')
      return
    }

    const passwordError = getPasswordRequirementError(forcePasswordForm.newPassword)
    if (passwordError) {
      setForcePasswordError(passwordError)
      return
    }

    setLoading(true)
    try {
      await changeTemporaryPassword({
        email: session.email,
        newPassword: forcePasswordForm.newPassword,
      })
      setSession((current) => ({ ...current, forcePasswordChange: false }))
      setForcePasswordForm(initialForcePasswordForm)
      setView('dashboard')
    } catch (error) {
      setForcePasswordError(error.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleRegister(event) {
    event.preventDefault()
    setMessage(null)
    setActionModal(null)

    if (!/^\d{11}$/.test(registerForm.contactNumber.trim())) {
      showAuthModal('error', 'Registration Error', 'Contact number must be exactly 11 digits.')
      return
    }

    setLoading(true)

    try {
      const response = await registerCustomer({
        email: registerForm.email,
        firstName: registerForm.firstName,
        lastName: registerForm.lastName,
        contactNumber: registerForm.contactNumber,
        address: registerForm.address,
      })

      setPendingVerification(response.data)
      setView('verify')
      showAuthModal('success', 'Registration Submitted', response.message)
    } catch (error) {
      showAuthModal('error', 'Registration Error', error.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleVerifyOtp(event) {
    event.preventDefault()
    setMessage(null)
    setActionModal(null)

    if (!OTP_CODE_PATTERN.test(otpCode)) {
      showAuthModal('error', 'Verification Error', 'OTP code must be exactly 6 digits.')
      return
    }

    setLoading(true)

    try {
      const response = await verifyCustomerOtp({
        email: pendingVerification?.email || registerForm.email,
        otpCode,
      })
      setSession(response.data)
      setProfileForm(customerToProfileForm(response.data.customer))
      setForcePasswordForm(initialForcePasswordForm)
      setForcePasswordError('')
      setPendingVerification(null)
      setOtpCode('')
      setView('dashboard')
      showAuthModal('success', 'Email Verified', response.message)
    } catch (error) {
      showAuthModal('error', 'Verification Error', error.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleForgotPassword(event) {
    event.preventDefault()
    setMessage(null)
    setActionModal(null)
    setLoading(true)

    try {
      const response = await forgotCustomerPassword(forgotForm)
      setResetForm({ ...initialResetForm, email: forgotForm.email })
      setView('reset-otp')
      showAuthModal('success', 'OTP Sent', response.message)
    } catch (error) {
      showAuthModal('error', 'Password Recovery Error', error.message)
    } finally {
      setLoading(false)
    }
  }

  function handleResetOtpContinue(event) {
    event.preventDefault()
    setMessage(null)
    setActionModal(null)

    if (!resetForm.email) {
      showAuthModal('error', 'Reset Password Error', 'Please request a reset OTP before continuing.')
      setView('forgot')
      return
    }

    if (!OTP_CODE_PATTERN.test(resetForm.otpCode)) {
      showAuthModal('error', 'Reset Password Error', 'OTP code must be exactly 6 digits.')
      return
    }

    setView('reset-password')
  }

  async function handleResetPassword(event) {
    event.preventDefault()
    setMessage(null)
    setActionModal(null)

    if (!resetForm.email) {
      showAuthModal('error', 'Reset Password Error', 'Please request a reset OTP before resetting your password.')
      setView('forgot')
      return
    }

    if (!OTP_CODE_PATTERN.test(resetForm.otpCode)) {
      showAuthModal('error', 'Reset Password Error', 'OTP code must be exactly 6 digits.')
      return
    }

    if (resetForm.newPassword !== resetForm.confirmPassword) {
      showAuthModal('error', 'Reset Password Error', 'Passwords do not match.')
      return
    }

    const passwordError = getPasswordRequirementError(resetForm.newPassword)
    if (passwordError) {
      showAuthModal('error', 'Reset Password Error', passwordError)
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
      showAuthModal('success', 'Password Reset', `${response.message} You can now log in.`)
    } catch (error) {
      showAuthModal('error', 'Reset Password Error', error.message)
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
      if (handleAuthenticatedError(error)) return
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

    if (!isPendingBooking(selectedBooking)) {
      setActionModal({ type: 'error', title: 'Update Error', text: 'Only pending bookings can be updated.' })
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
      if (handleAuthenticatedError(error)) return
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

    if (!isPendingBooking(booking)) {
      setActionModal({ type: 'error', title: 'Delete Error', text: 'Only pending bookings can be deleted.' })
      return
    }

    const confirmed = typeof globalThis.confirm === 'function'
      ? globalThis.confirm(`Delete booking ${booking.bookingReference}?`)
      : true

    if (!confirmed) return

    try {
      setLoading(true)
      const response = await deleteBooking(booking.bookingId, token, booking.version)
      setBookings((current) => current.filter((item) => item.bookingId !== booking.bookingId))
      if (selectedBooking?.bookingId === booking.bookingId) {
        setSelectedBooking(null)
      }
      setActiveModule('my-bookings')
      setActionModal({ type: 'success', title: 'Booking Deleted', text: response.message })
    } catch (error) {
      if (handleAuthenticatedError(error)) return
      setActionModal({ type: 'error', title: 'Delete Error', text: error.message })
    } finally {
      setLoading(false)
    }
  }

  async function handleSubmitFeedback(event) {
    event.preventDefault()

    if (!feedbackForm.bookingId) {
      setActionModal({ type: 'error', title: 'Feedback Error', text: 'Select a completed booking before submitting feedback.' })
      return
    }
    if (!feedbackForm.comment.trim()) {
      setActionModal({ type: 'error', title: 'Feedback Error', text: 'Feedback comment is required.' })
      return
    }

    try {
      setLoading(true)
      const response = await createFeedback({
        bookingId: feedbackForm.bookingId,
        customerId: customer.customerId,
        rating: Number(feedbackForm.rating),
        comment: feedbackForm.comment,
      }, token)
      setFeedbacks((current) => [response.data, ...current])
      setFeedbackForm(initialFeedbackForm)
      setActionModal({ type: 'success', title: 'Feedback Submitted', text: response.message })
    } catch (error) {
      if (handleAuthenticatedError(error)) return
      setActionModal({ type: 'error', title: 'Feedback Error', text: error.message })
    } finally {
      setLoading(false)
    }
  }

  async function handleUpdateProfile(event) {
    event.preventDefault()

    if (!profileForm.firstName.trim() || !profileForm.lastName.trim() || !profileForm.contactNumber.trim() || !profileForm.address.trim()) {
      setActionModal({ type: 'error', title: 'Profile Error', text: 'All profile fields are required.' })
      return
    }
    if (!/^\d{11}$/.test(profileForm.contactNumber.trim())) {
      setActionModal({ type: 'error', title: 'Profile Error', text: 'Contact number must be exactly 11 digits.' })
      return
    }

    try {
      setLoading(true)
      const response = await updateCustomerProfile(customer.customerId, profileForm, token)
      setSession((current) => ({ ...current, customer: response.data }))
      setProfileForm(customerToProfileForm(response.data))
      setActionModal({ type: 'success', title: 'Profile Updated', text: response.message })
    } catch (error) {
      if (handleAuthenticatedError(error)) return
      setActionModal({ type: 'error', title: 'Profile Error', text: error.message })
    } finally {
      setLoading(false)
    }
  }

  async function handleSearchBookingLocation() {
    const pinnedCoordinates = parsePinnedLocationCoordinates(bookingForm.mapSearch)

    if (pinnedCoordinates) {
      const pinnedLocation = getMapboxSearchUrl({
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
      setMessage({ type: 'success', text: 'Pinned Mapbox coordinates are ready to save.' })
      return
    }

    const query = bookingForm.mapSearch

    if (!query) {
      setMessage({ type: 'error', text: 'Enter a pinned location before searching Mapbox.' })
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
        text: 'Location was not found. Search a more specific place or paste latitude, longitude from Mapbox.',
      })
    } finally {
      setLocationLoading(false)
    }
  }

  function selectLocationSuggestion(location, successMessage = 'Location selected. Coordinates will be saved with the booking.') {
    setBookingForm((current) => ({
      ...current,
      mapSearch: location.address,
      pinnedLocation: getMapboxSearchUrl(location, customer, false),
      latitude: location.latitude,
      longitude: location.longitude,
    }))
    setMessage({ type: 'success', text: successMessage })
  }

  function pinBookingLocation({ latitude, longitude }) {
    const nextMapSearch = `${latitude},${longitude}`

    setBookingForm((current) => ({
      ...current,
      mapSearch: nextMapSearch,
      pinnedLocation: getMapboxSearchUrl({ latitude, longitude }, customer, false),
      latitude,
      longitude,
    }))
    setMessage({ type: 'success', text: 'Pinned Mapbox location updated.' })
  }

  function handleLogout() {
    resetSessionState()
    setActionModal(null)
    setMessage(null)
  }

  function handleViewBooking(booking) {
    setSelectedBooking(booking)
    setActiveModule('booking-details')
  }

  function handleEditBooking(booking) {
    if (!isPendingBooking(booking)) {
      setActionModal({ type: 'error', title: 'Update Error', text: 'Only pending bookings can be updated.' })
      return
    }

    setSelectedBooking(booking)
    setBookingForm(bookingToForm(booking))
    setLocationSuggestions([])
    setActiveModule('edit-booking')
  }

  if (session && view === 'dashboard' && sessionRole === 'ADMIN') {
    return <RoleDashboard initialConfirmationModal={initialConfirmationModal} initialModule={initialModule} initialRepairRequests={initialBookings} initialTechnicianMode={initialTechnicianMode} initialTechnicians={initialTechnicians} role="admin" session={session} message={message} onLogout={handleLogout} onSessionExpired={handleExpiredSession} />
  }

  if (session && view === 'dashboard' && sessionRole === 'TECHNICIAN') {
    return <RoleDashboard initialConfirmationModal={initialConfirmationModal} initialModule={initialModule} initialRepairRequests={initialBookings} initialTechnicians={initialTechnicians} role="technician" session={session} message={message} onLogout={handleLogout} onSessionExpired={handleExpiredSession} />
  }

  if (session && view === 'dashboard') {
    return (
      <>
        <CustomerShell
        actionModal={actionModal}
        activeModule={activeModule}
        bookingForm={bookingForm}
        bookings={bookings}
        customer={customer}
        customerInitials={customerInitials}
        customerName={customerName}
        feedbackForm={feedbackForm}
        feedbackLoadError={feedbackLoadError}
        feedbacks={feedbacks}
        loading={loading}
        locationLoading={locationLoading}
        locationSuggestions={locationSuggestions}
        message={message}
        profileForm={profileForm}
        selectedBooking={selectedBooking}
        session={session}
        setActiveModule={setActiveModule}
        setBookingForm={setBookingForm}
        setFeedbackForm={setFeedbackForm}
        setLocationSuggestions={setLocationSuggestions}
        setProfileForm={setProfileForm}
        onActionModalClose={() => setActionModal(null)}
        onBookingChange={updateBookingForm}
        onCreateBooking={handleCreateBooking}
        onDeleteBooking={handleDeleteBooking}
        onEditBooking={handleEditBooking}
        onFeedbackSubmit={handleSubmitFeedback}
        onLogout={handleLogout}
        onPinLocation={pinBookingLocation}
        onProfileSubmit={handleUpdateProfile}
        onSearchLocation={handleSearchBookingLocation}
        onSelectLocation={selectLocationSuggestion}
        onUpdateBooking={handleUpdateBooking}
        onViewBooking={handleViewBooking}
      />
        {session?.forcePasswordChange && (
          <ForcePasswordChangeModal
            copy="Create a new password before continuing to your customer dashboard."
            error={forcePasswordError}
            form={forcePasswordForm}
            loading={loading}
            onChange={updateForm(setForcePasswordForm)}
            onSubmit={handleForceTechnicianPasswordChange}
          />
        )}
      </>
    )
  }

  if (view === 'landing') {
    return (
      <>
        <LandingPage
          onLogin={() => setView('login')}
          onRegister={() => setView('register')}
        />
        {actionModal && (
          <ActionModal
            modal={actionModal}
            onClose={() => setActionModal(null)}
          />
        )}
      </>
    )
  }

  if (view === 'staff-landing') {
    return (
      <>
        <StaffLandingPage
          onAdminLogin={() => setView('admin-login')}
          onTechnicianLogin={() => setView('technician-login')}
        />
        {actionModal && (
          <ActionModal
            modal={actionModal}
            onClose={() => setActionModal(null)}
          />
        )}
      </>
    )
  }

  if (view === 'admin-login' || view === 'technician-login') {
    const role = view === 'admin-login' ? 'admin' : 'technician'

    return (
      <StaffAuthPage
        actionModal={actionModal}
        forcePasswordError={forcePasswordError}
        forcePasswordForm={forcePasswordForm}
        loading={loading}
        role={role}
        roleLoginForm={roleLoginForms[role]}
        session={session}
        view={view}
        onBack={() => setView('staff-landing')}
        onCloseActionModal={() => setActionModal(null)}
        onForcePasswordChange={updateForm(setForcePasswordForm)}
        onForcePasswordSubmit={handleForceTechnicianPasswordChange}
        onRoleFormChange={(event) => {
          const { name, value } = event.target
          setRoleLoginForms((current) => ({
            ...current,
            [role]: { ...current[role], [name]: value },
          }))
        }}
        onRoleLogin={(event) => handleRoleLogin(event, role)}
      />
    )
  }

  return (
    <CustomerAuthPage
      actionModal={actionModal}
      forgotForm={forgotForm}
      loading={loading}
      loginForm={loginForm}
      otpCode={otpCode}
      pendingVerification={pendingVerification}
      registerForm={registerForm}
      resetForm={resetForm}
      showForcePasswordChange={false}
      view={view}
      onCloseActionModal={() => setActionModal(null)}
      onForcePasswordChange={updateForm(setForcePasswordForm)}
      onForcePasswordSubmit={handleForceTechnicianPasswordChange}
      onForgotChange={updateForm(setForgotForm)}
      onForgotPassword={handleForgotPassword}
      onLogin={handleLogin}
      onLoginChange={updateForm(setLoginForm)}
      onOtpCodeChange={(value) => setOtpCode(normalizeOtpCode(value))}
      onRegister={handleRegister}
      onRegisterChange={updateForm(setRegisterForm)}
      onResetChange={updateForm(setResetForm)}
      onResetOtpContinue={handleResetOtpContinue}
      onResetPassword={handleResetPassword}
      onSetView={setView}
      onVerifyOtp={handleVerifyOtp}
    />
  )
}

export default App
