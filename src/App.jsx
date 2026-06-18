import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  assignTechnicianToBooking,
  changeTechnicianPassword,
  createBooking,
  createFeedback,
  createTechnician,
  deleteBooking,
  deleteTechnician,
  forgotCustomerPassword,
  getAllBookings,
  getCustomerBookings,
  getCustomerFeedbacks,
  getTechnicianBookings,
  getTechnicians,
  isUnauthorizedError,
  loginAdmin,
  loginCustomer,
  loginTechnician,
  registerCustomer,
  resetCustomerPassword,
  searchLocationSuggestions,
  updateBooking,
  updateBookingStatus,
  updateCustomerProfile,
  updateTechnician,
  verifyCustomerOtp,
} from './api'
import { clearBookingFields, getEmptyBookingForm } from './bookingForm'
import logoUrl from '../logo.svg'
import 'mapbox-gl/dist/mapbox-gl.css'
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

const initialForcePasswordForm = {
  newPassword: '',
  confirmPassword: '',
}

const initialFeedbackForm = {
  bookingId: '',
  rating: '5',
  comment: '',
}

const initialTechnicianForm = {
  email: '',
  password: '',
  firstName: '',
  lastName: '',
  profilePhoto: '',
  contactNumber: '',
  area: '',
  specialization: '',
  availabilityStatus: 'AVAILABLE',
  availableDays: '',
  availableStartTime: '',
  availableEndTime: '',
  availableHours: {},
}

const initialAssignTechnicianForm = {
  bookingId: '',
  technicianId: '',
  assignedSchedule: '',
  adminNotes: '',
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
const calendarWeekDays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

const mapboxAccessToken = import.meta.env?.VITE_MAPBOX_ACCESS_TOKEN || ''
const defaultMapboxLocation = {
  latitude: '14.3214',
  longitude: '120.9073',
  label: 'General Trias Cavite Philippines',
}

const sessionExpiredModal = {
  type: 'session-expired',
  title: 'Session Expired',
  text: 'Your session expired. Please log in again.',
}

function getStoredSessionState() {
  const saved = localStorage.getItem('hsr.customer.session')

  if (!saved) return { expired: false, session: null }

  try {
    const storedSession = JSON.parse(saved)

    if (isSessionExpired(storedSession)) {
      localStorage.removeItem('hsr.customer.session')
      return { expired: true, session: null }
    }

    return { expired: false, session: storedSession }
  } catch {
    localStorage.removeItem('hsr.customer.session')
    return { expired: false, session: null }
  }
}

function getSessionRole(session) {
  return String(session?.role || session?.activeRole || '').toUpperCase()
}

function getSessionExpiryTime(session) {
  if (!session?.expiresAt) return null

  const expiresAt = Date.parse(session.expiresAt)
  return Number.isFinite(expiresAt) ? expiresAt : null
}

function isSessionExpired(session) {
  const expiresAt = getSessionExpiryTime(session)
  return expiresAt !== null && expiresAt <= Date.now()
}

function getSessionExpiryDelay(session) {
  const expiresAt = getSessionExpiryTime(session)
  return expiresAt === null ? null : Math.max(expiresAt - Date.now(), 0)
}

function getCustomerName(customer) {
  const name = [customer?.firstName, customer?.lastName]
    .map((part) => String(part || '').trim())
    .filter(Boolean)
    .join(' ')

  return name || customer?.email || 'Customer'
}

function getCustomerInitials(customerName) {
  const initials = String(customerName || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')

  return initials || 'C'
}

function isExpectedRole(session, expectedRole) {
  return getSessionRole(session) === expectedRole
}

function getMapboxLocation({ latitude, longitude, mapSearch, fullAddress }, customer, useAddressFallback = true) {
  const label = mapSearch || (useAddressFallback ? fullAddress || customer?.address : '') || defaultMapboxLocation.label

  if (latitude && longitude) {
    return {
      latitude: String(latitude),
      longitude: String(longitude),
      label,
    }
  }

  return {
    ...defaultMapboxLocation,
    label,
  }
}

function getMapboxSearchUrl({ latitude, longitude, mapSearch, fullAddress }, customer, useAddressFallback = true) {
  const location = getMapboxLocation({ latitude, longitude, mapSearch, fullAddress }, customer, useAddressFallback)

  if (latitude && longitude) {
    return `https://www.mapbox.com/search?query=${encodeURIComponent(`${location.latitude},${location.longitude}`)}`
  }

  return `https://www.mapbox.com/search?query=${encodeURIComponent(location.label)}`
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
      pinnedLocation: getMapboxSearchUrl({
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
    ['Payment method', resolvedBookingForm.paymentMethod],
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

  if (!isFutureBookingDate(resolvedBookingForm.preferredDate)) {
    throw new Error('Preferred date must be tomorrow or later.')
  }

  if (!resolvedBookingForm.pinnedLocation) {
    resolvedBookingForm = {
      ...resolvedBookingForm,
      pinnedLocation: getMapboxSearchUrl(resolvedBookingForm, customer, false),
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

function getTomorrowDateInputValue() {
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  return formatDateInputValue(tomorrow)
}

function formatDateInputValue(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function isFutureBookingDate(value) {
  if (!value) return false
  return value >= getTomorrowDateInputValue()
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
    pinnedLocation: getMapboxSearchUrl({
      latitude: booking.latitude,
      longitude: booking.longitude,
      fullAddress: booking.fullAddress,
    }),
    latitude: booking.latitude || '',
    longitude: booking.longitude || '',
    preferredDate: booking.preferredDate || '',
    preferredTime: booking.preferredTime ? String(booking.preferredTime).slice(0, 5) : '',
    paymentMethod: booking.paymentMethod || 'CASH',
  }
}

function customerToProfileForm(customer) {
  return {
    firstName: customer?.firstName || '',
    lastName: customer?.lastName || '',
    contactNumber: customer?.contactNumber || '',
    address: customer?.address || '',
  }
}

function getInitialView(initialView, session, initialPath) {
  if (initialView) return initialView
  if (session && getSessionRole(session) === 'TECHNICIAN' && session.forcePasswordChange) return 'technician-login'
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
      setter((current) => ({ ...current, [name]: value }))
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

    if (forcePasswordForm.newPassword.trim().length < 8) {
      setForcePasswordError('Password must be at least 8 characters.')
      return
    }

    setLoading(true)
    try {
      await changeTechnicianPassword({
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

    if (registerForm.password !== registerForm.confirmPassword) {
      showAuthModal('error', 'Registration Error', 'Passwords do not match.')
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
    setLoading(true)

    try {
      const response = await verifyCustomerOtp({
        email: pendingVerification?.email || registerForm.email,
        otpCode,
      })
      setSession(response.data)
      setProfileForm(customerToProfileForm(response.data.customer))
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
      setResetForm((current) => ({ ...current, email: forgotForm.email }))
      setView('reset-otp')
      showAuthModal('success', 'OTP Sent', response.message)
    } catch (error) {
      showAuthModal('error', 'Password Recovery Error', error.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleResetPassword(event) {
    event.preventDefault()
    setMessage(null)
    setActionModal(null)

    if (resetForm.newPassword !== resetForm.confirmPassword) {
      showAuthModal('error', 'Reset Password Error', 'Passwords do not match.')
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
      const response = await deleteBooking(booking.bookingId, token)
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
      <div className="app">
        <aside className="sidebar">
          <div className="brand">
            <div className="logo">{customerInitials}</div>
            <span>{customerName}</span>
          </div>
          <nav className="menu">
            <button className={activeModule === 'dashboard' ? 'active' : ''} type="button" onClick={() => setActiveModule('dashboard')}>Dashboard</button>
            <button className={activeModule === 'book-repair' ? 'active' : ''} type="button" onClick={() => setActiveModule('book-repair')}>Book Repair</button>
            <button className={activeModule === 'my-bookings' ? 'active' : ''} type="button" onClick={() => setActiveModule('my-bookings')}>My Bookings</button>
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
              onPinLocation={pinBookingLocation}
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
              onPinLocation={pinBookingLocation}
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

          {activeModule === 'feedback' && (
            <FeedbackPage
              bookings={bookings}
              feedbackForm={feedbackForm}
              feedbackLoadError={feedbackLoadError}
              feedbacks={feedbacks}
              loading={loading}
              onChange={updateForm(setFeedbackForm)}
              onRatingChange={(rating) => setFeedbackForm((current) => ({ ...current, rating: String(rating) }))}
              onSubmit={handleSubmitFeedback}
            />
          )}

          {activeModule === 'profile' && (
            <ProfilePage
              customerName={customerName}
              email={session.email}
              loading={loading}
              onChange={(event) => {
                const { name, value } = event.target
                setProfileForm((current) => ({
                  ...current,
                  [name]: name === 'contactNumber' ? value.replace(/\D/g, '').slice(0, 11) : value,
                }))
              }}
              onSubmit={handleUpdateProfile}
              profileForm={profileForm}
            />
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
      <main className="login-page staff-login-page">
        <AuthIntro view={view} />

        <section className="right-panel">
          <RoleLoginForm
            role={role}
            form={roleLoginForms[role]}
            loading={loading}
            onBack={() => setView('staff-landing')}
            onChange={(event) => {
              const { name, value } = event.target
              setRoleLoginForms((current) => ({
                ...current,
                [role]: { ...current[role], [name]: value },
              }))
            }}
            onSubmit={(event) => handleRoleLogin(event, role)}
          />
        </section>
        {actionModal && (
          <ActionModal
            modal={actionModal}
            onClose={() => setActionModal(null)}
          />
        )}
        {role === 'technician' && session?.forcePasswordChange && (
          <ForcePasswordChangeModal
            error={forcePasswordError}
            form={forcePasswordForm}
            loading={loading}
            onChange={updateForm(setForcePasswordForm)}
            onSubmit={handleForceTechnicianPasswordChange}
          />
        )}
      </main>
    )
  }

  return (
    <main className="login-page customer-login-page">
      <AuthIntro view={view} />

      <section className="right-panel">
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
          <form className="form-card register-card" onSubmit={handleRegister}>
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

            <button className="register-submit" type="submit" disabled={loading}>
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
          <form className="form-card verify-card" onSubmit={handleVerifyOtp}>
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

            <button className="verify-submit" type="submit" disabled={loading}>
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
      {actionModal && (
        <ActionModal
          modal={actionModal}
          onClose={() => setActionModal(null)}
        />
      )}
    </main>
  )
}

function LandingPage({ onLogin, onRegister }) {
  return (
    <main className="landing-body">
      <header className="landing-nav">
        <div className="landing-brand">
          <BrandLogo />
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

function BrandLogo() {
  return (
    <img className="landing-logo" src={logoUrl} alt="" aria-hidden="true" />
  )
}

function RoleLoginForm({ role, form, loading, onBack, onChange, onSubmit }) {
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

function RoleDashboard({ initialConfirmationModal = null, initialModule, initialRepairRequests = [], initialTechnicianMode, initialTechnicians, role, session, message, onLogout, onSessionExpired }) {
  const isAdmin = role === 'admin'
  const [activeModule, setActiveModule] = useState(initialModule || 'dashboard')
  const [repairRequests, setRepairRequests] = useState(initialRepairRequests)
  const [repairRequestsLoading, setRepairRequestsLoading] = useState(isAdmin && initialRepairRequests.length === 0)
  const [selectedRepairRequest, setSelectedRepairRequest] = useState(initialRepairRequests[0] || null)
  const [assignTechnicianForm, setAssignTechnicianForm] = useState(initialAssignTechnicianForm)
  const [technicians, setTechnicians] = useState(initialTechnicians || [])
  const [technicianForm, setTechnicianForm] = useState(initialTechnicianForm)
  const [selectedTechnician, setSelectedTechnician] = useState(initialTechnicianMode === 'view' ? initialTechnicians?.[0] || null : null)
  const [technicianMode, setTechnicianMode] = useState(initialTechnicianMode || 'list')
  const [technicianMessage, setTechnicianMessage] = useState(null)
  const [technicianBookings, setTechnicianBookings] = useState(isAdmin ? [] : initialRepairRequests)
  const [technicianBookingsLoading, setTechnicianBookingsLoading] = useState(!isAdmin && initialRepairRequests.length === 0 && Boolean(session?.technician?.technicianId))
  const [selectedTechnicianBooking, setSelectedTechnicianBooking] = useState(isAdmin ? null : initialRepairRequests[0] || null)
  const [actionModal, setActionModal] = useState(null)
  const [confirmationModal, setConfirmationModal] = useState(initialConfirmationModal)
  const modules = isAdmin
    ? ['dashboard', 'repair-requests', 'assign-technician', 'technicians', 'payments', 'reports']
    : ['dashboard', 'assigned-jobs', 'navigation', 'repair-report', 'status']
  const labels = {
    dashboard: 'Dashboard',
    'repair-requests': 'Repair Request',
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
    if (!session) return undefined

    if (isSessionExpired(session)) {
      const expiredTimer = globalThis.setTimeout(onSessionExpired, 0)
      return () => globalThis.clearTimeout(expiredTimer)
    }

    const expiryDelay = getSessionExpiryDelay(session)
    if (expiryDelay === null) return undefined

    const expiryTimer = globalThis.setTimeout(onSessionExpired, expiryDelay)
    return () => globalThis.clearTimeout(expiryTimer)
  }, [activeModule, onSessionExpired, session])

  const handleRoleAuthenticatedError = useCallback((error) => {
    if (!isUnauthorizedError(error)) return false

    onSessionExpired()
    return true
  }, [onSessionExpired])

  useEffect(() => {
    if (!isAdmin || !session?.token) return

    getTechnicians(session.token)
      .then(setTechnicians)
      .catch((error) => {
        if (handleRoleAuthenticatedError(error)) return
        setTechnicianMessage({ type: 'error', text: error.message })
      })
  }, [handleRoleAuthenticatedError, isAdmin, session?.token])

  useEffect(() => {
    if (!isAdmin || !session?.token) return

    getAllBookings(session.token)
      .then(setRepairRequests)
      .catch((error) => {
        if (handleRoleAuthenticatedError(error)) return
        setTechnicianMessage({ type: 'error', text: error.message })
      })
      .finally(() => setRepairRequestsLoading(false))
  }, [handleRoleAuthenticatedError, isAdmin, session?.token])

  useEffect(() => {
    const technicianId = session?.technician?.technicianId
    if (isAdmin || !session?.token || !technicianId) {
      return
    }

    getTechnicianBookings(technicianId, session.token)
      .then((bookings) => {
        setTechnicianBookings(bookings)
        setSelectedTechnicianBooking((current) => {
          if (current && bookings.some((booking) => booking.bookingId === current.bookingId)) {
            return bookings.find((booking) => booking.bookingId === current.bookingId)
          }

          return bookings[0] || null
        })
      })
      .catch((error) => {
        if (handleRoleAuthenticatedError(error)) return
        setTechnicianMessage({ type: 'error', text: error.message })
      })
      .finally(() => setTechnicianBookingsLoading(false))
  }, [handleRoleAuthenticatedError, isAdmin, session?.technician?.technicianId, session?.token])

  function handleViewRepairRequest(request) {
    setSelectedRepairRequest(request)
    setActiveModule('repair-request-details')
  }

  async function handleAssignTechnician(payload) {
    setTechnicianMessage(null)
    if (!payload.bookingId) {
      setActionModal({ type: 'error', title: 'Assignment Error', text: 'Select a booking before assigning a technician.' })
      return
    }

    try {
      const response = await assignTechnicianToBooking(payload.bookingId, {
        technicianId: payload.technicianId,
        assignedSchedule: payload.assignedSchedule,
        adminNotes: payload.adminNotes,
      }, session.token)
      setRepairRequests((current) => current.map((request) => (
        request.bookingId === payload.bookingId ? response.data : request
      )))
      setSelectedRepairRequest(response.data)
      setAssignTechnicianForm(initialAssignTechnicianForm)
      setActionModal({ type: 'success', title: 'Technician Assigned', text: response.message })
    } catch (error) {
      if (handleRoleAuthenticatedError(error)) return
      setActionModal({ type: 'error', title: 'Assignment Error', text: error.message })
    }
  }

  function handleRepairRequestStatusChange(request, bookingStatus) {
    if (!request?.bookingId) {
      setActionModal({ type: 'error', title: 'Status Error', text: 'Select a repair request before updating status.' })
      return
    }

    const statusLabel = formatServiceName(bookingStatus)
    setConfirmationModal({
      bookingStatus,
      request,
      title: `Are you sure to ${statusLabel.toLowerCase()} this request?`,
      text: `${request.bookingReference || request.bookingId} will be marked as ${statusLabel}.`,
    })
  }

  async function confirmRepairRequestStatusChange() {
    if (!confirmationModal?.request?.bookingId) return

    const { bookingStatus, request } = confirmationModal
    const statusLabel = formatServiceName(bookingStatus)
    setConfirmationModal(null)
    setTechnicianMessage(null)

    try {
      const response = await updateBookingStatus(request.bookingId, bookingStatus, session.token)
      setRepairRequests((current) => current.map((item) => (
        item.bookingId === request.bookingId ? response.data : item
      )))
      setSelectedRepairRequest(response.data)
      setActionModal({ type: 'success', title: `Request ${statusLabel}`, text: response.message })
    } catch (error) {
      if (handleRoleAuthenticatedError(error)) return
      setActionModal({ type: 'error', title: 'Status Error', text: error.message })
    }
  }

  async function handleAddTechnician(technician) {
    setTechnicianMessage(null)
    try {
      const response = await createTechnician(technician, session.token)
      setTechnicians((current) => [response.data, ...current])
      setTechnicianForm(initialTechnicianForm)
      setTechnicianMode('list')
      setActionModal({ type: 'success', title: 'Technician Added', text: response.message })
    } catch (error) {
      if (handleRoleAuthenticatedError(error)) return
      setActionModal({ type: 'error', title: 'Add Error', text: error.message })
    }
  }

  async function handleUpdateTechnician(technician) {
    if (!selectedTechnician?.technicianId) {
      setActionModal({ type: 'error', title: 'Update Error', text: 'Select a technician before updating.' })
      return
    }

    setTechnicianMessage(null)
    try {
      const response = await updateTechnician(selectedTechnician.technicianId, technician, session.token)
      setTechnicians((current) => current.map((item) => (
        item.technicianId === selectedTechnician.technicianId ? response.data : item
      )))
      setSelectedTechnician(response.data)
      setTechnicianForm(initialTechnicianForm)
      setTechnicianMode('view')
      setActionModal({ type: 'success', title: 'Technician Updated', text: response.message })
    } catch (error) {
      if (handleRoleAuthenticatedError(error)) return
      setActionModal({ type: 'error', title: 'Update Error', text: error.message })
    }
  }

  async function handleDeleteTechnician(technician) {
    if (!technician?.technicianId) {
      setActionModal({ type: 'error', title: 'Delete Error', text: 'Select a technician before deleting.' })
      return
    }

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
      setActionModal({ type: 'success', title: 'Technician Deleted', text: response.message })
    } catch (error) {
      if (handleRoleAuthenticatedError(error)) return
      setActionModal({ type: 'error', title: 'Delete Error', text: error.message })
    }
  }

  function handleViewTechnicianBooking(booking) {
    setSelectedTechnicianBooking(booking)
    setActiveModule('customer-details')
  }

  function handleTechnicianStatusChange(booking, bookingStatus) {
    if (!booking?.bookingId) {
      setActionModal({ type: 'error', title: 'Status Error', text: 'Select an assigned job before updating status.' })
      return
    }

    const statusLabel = formatServiceName(bookingStatus)
    setConfirmationModal({
      bookingStatus,
      request: booking,
      source: 'technician',
      title: `Are you sure to mark this job as ${statusLabel}?`,
      text: `${booking.bookingReference || booking.bookingId} will be marked as ${statusLabel}.`,
    })
  }

  async function confirmTechnicianStatusChange(modal) {
    const { bookingStatus, request } = modal
    const statusLabel = formatServiceName(bookingStatus)
    setConfirmationModal(null)
    setTechnicianMessage(null)

    try {
      const response = await updateBookingStatus(request.bookingId, bookingStatus, session.token)
      setTechnicianBookings((current) => current.map((item) => (
        item.bookingId === request.bookingId ? response.data : item
      )))
      setSelectedTechnicianBooking(response.data)
      setActionModal({ type: 'success', title: `Job ${statusLabel}`, text: response.message })
    } catch (error) {
      if (handleRoleAuthenticatedError(error)) return
      setActionModal({ type: 'error', title: 'Status Error', text: error.message })
    }
  }

  async function handleRepairReportSubmit(report) {
    if (!selectedTechnicianBooking?.bookingId) {
      setActionModal({ type: 'error', title: 'Report Error', text: 'Select an assigned job before submitting a repair report.' })
      return
    }

    if (String(selectedTechnicianBooking.bookingStatus || '').toUpperCase() !== 'ON_THE_WAY') {
      setActionModal({ type: 'error', title: 'Report Error', text: 'Mark the job as going to the customer house before completing it.' })
      return
    }

    if (!report.diagnosis.trim() || !report.repairNotes.trim() || !report.partsReplaced.trim() || !report.serviceCost.trim()) {
      setActionModal({ type: 'error', title: 'Validation Error', text: 'Diagnosis, repair notes, parts replaced, and service cost are required.' })
      return
    }

    handleTechnicianStatusChange(selectedTechnicianBooking, 'COMPLETED')
  }

  function confirmRoleStatusChange() {
    if (!confirmationModal?.request?.bookingId) return

    if (confirmationModal.source === 'technician') {
      confirmTechnicianStatusChange(confirmationModal)
      return
    }

    confirmRepairRequestStatusChange()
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
            assignTechnicianForm={assignTechnicianForm}
            email={session.email}
            repairRequests={repairRequests}
            repairRequestsLoading={repairRequestsLoading}
            selectedRepairRequest={selectedRepairRequest}
            selectedTechnician={selectedTechnician}
            setSelectedTechnician={setSelectedTechnician}
            setTechnicianForm={setTechnicianForm}
            setTechnicianMode={setTechnicianMode}
            technicianForm={technicianForm}
            technicianMode={technicianMode}
            technicians={technicians}
            onAddTechnician={handleAddTechnician}
            onAssignTechnician={handleAssignTechnician}
            onDeleteTechnician={handleDeleteTechnician}
            onRepairRequestStatusChange={handleRepairRequestStatusChange}
            onShowActionModal={setActionModal}
            onViewRepairRequest={handleViewRepairRequest}
            onBackToRepairRequests={() => setActiveModule('repair-requests')}
            setAssignTechnicianForm={setAssignTechnicianForm}
            onUpdateTechnician={handleUpdateTechnician}
          />
        ) : (
          <TechnicianModule
            module={activeModule}
            bookings={technicianBookings}
            bookingsLoading={technicianBookingsLoading}
            email={session.email}
            selectedBooking={selectedTechnicianBooking}
            technician={session.technician}
            onRepairReportSubmit={handleRepairReportSubmit}
            onSelectBooking={setSelectedTechnicianBooking}
            onStatusChange={handleTechnicianStatusChange}
            onViewBooking={handleViewTechnicianBooking}
          />
        )}
      </main>
      {actionModal && (
        <ActionModal
          modal={actionModal}
          onClose={() => setActionModal(null)}
        />
      )}
      {confirmationModal && (
        <ConfirmationModal
          modal={confirmationModal}
          onCancel={() => setConfirmationModal(null)}
          onConfirm={confirmRoleStatusChange}
        />
      )}
    </div>
  )
}

function AdminModule({
  module,
  assignTechnicianForm,
  email,
  repairRequests,
  repairRequestsLoading,
  selectedRepairRequest,
  selectedTechnician,
  setSelectedTechnician,
  setTechnicianForm,
  setTechnicianMode,
  technicianForm,
  technicianMode,
  technicians,
  onAddTechnician,
  onAssignTechnician,
  onDeleteTechnician,
  onRepairRequestStatusChange,
  onShowActionModal,
  onBackToRepairRequests,
  onViewRepairRequest,
  setAssignTechnicianForm,
  onUpdateTechnician,
}) {
  if (module === 'repair-request-details') {
    return (
      <AdminRepairRequestDetailsPage
        request={selectedRepairRequest}
        onBack={onBackToRepairRequests}
      />
    )
  }

  if (module === 'repair-requests') {
    const pendingRequests = getPendingRepairRequests(repairRequests)

    return (
      <>
        <PageHeader title="Repair Request" copy="Review pending repair requests from all customers." />
        <div className="card table-card">
          <div className="table-card-header">
            <div>
              <h2>Pending Repair Request</h2>
              <p>{pendingRequests.length} pending request{pendingRequests.length === 1 ? '' : 's'} found.</p>
            </div>
          </div>
          <table>
            <thead><tr><th>Reference</th><th>Customer</th><th>Contact</th><th>Device</th><th>Issue</th><th>Preferred Date and Time</th><th>Address</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {repairRequestsLoading ? (
                <tr><td colSpan="9">Loading pending requests...</td></tr>
              ) : pendingRequests.length > 0 ? pendingRequests.map((request) => (
                <tr key={request.bookingId || request.bookingReference}>
                  <td>
                    <button
                      className="reference-link"
                      type="button"
                      onClick={() => onViewRepairRequest(request)}
                    >
                      {request.bookingReference || 'No reference'}
                    </button>
                  </td>
                  <td>{request.customerName || request.customerId || 'Customer'}</td>
                  <td>{request.customerContactNumber || 'Not available'}</td>
                  <td>{[request.deviceBrand, request.deviceModel].filter(Boolean).join(' ') || 'Not set'}</td>
                  <td>{formatServiceName(request.repairCategory)}</td>
                  <td>{formatPreferredSchedule(request)}</td>
                  <td className="wrap-cell">{request.fullAddress || 'Not set'}</td>
                  <td><span className={`badge ${statusClass(request.bookingStatus)}`}>{formatServiceName(request.bookingStatus || 'PENDING')}</span></td>
                  <td>
                    <div className="table-actions">
                      <button
                        className="icon-action approve"
                        type="button"
                        aria-label={`Approve request ${request.bookingReference}`}
                        title="Approve request"
                        onClick={() => onRepairRequestStatusChange(request, 'APPROVED')}
                      >
                        <CheckIcon />
                      </button>
                      <button
                        className="icon-action danger"
                        type="button"
                        aria-label={`Cancel request ${request.bookingReference}`}
                        title="Cancel request"
                        onClick={() => onRepairRequestStatusChange(request, 'CANCELLED')}
                      >
                        X
                      </button>
                    </div>
                  </td>
                </tr>
              )) : (
                <tr><td colSpan="9">No pending repair requests.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </>
    )
  }

  if (module === 'assign-technician') {
    const assignableRequests = getAssignableRepairRequests(repairRequests)
    const selectedRequest = assignableRequests.find((request) => request.bookingId === assignTechnicianForm.bookingId) || assignableRequests[0] || null
    const availableTechnicians = selectedRequest
      ? technicians.filter((technician) => isTechnicianAvailableForBooking(technician, selectedRequest))
      : []
    const selectedTechnician = availableTechnicians.find((technician) => technician.technicianId === assignTechnicianForm.technicianId) || null
    const assignedSchedule = assignTechnicianForm.assignedSchedule || getBookingPreferredDateTimeLocal(selectedRequest)

    function updateAssignForm(event) {
      const { name, value } = event.target
      setAssignTechnicianForm((current) => ({
        ...current,
        [name]: value,
        ...(name === 'bookingId' ? { assignedSchedule: '', technicianId: '' } : {}),
      }))
    }

    function submitAssignment(event) {
      event.preventDefault()
      const bookingId = assignTechnicianForm.bookingId || selectedRequest?.bookingId || ''

      if (!bookingId) {
        onAssignTechnician({ ...assignTechnicianForm, bookingId })
        return
      }

      onAssignTechnician({
        ...assignTechnicianForm,
        assignedSchedule,
        bookingId,
      })
    }

    return (
      <>
        <PageHeader title="Assign Technician" copy="Assign an available technician to a pending repair request." />
        <section className="grid-2">
          <form className="card" onSubmit={submitAssignment}>
            <h2>Assign Technician</h2>
            <div className="form-group">
              <label htmlFor="assignBookingId">Booking Reference</label>
              <select
                id="assignBookingId"
                name="bookingId"
                value={assignTechnicianForm.bookingId || selectedRequest?.bookingId || ''}
                onChange={updateAssignForm}
                required
              >
                {assignableRequests.length === 0 ? (
                  <option value="">No approved request available</option>
                ) : assignableRequests.map((request) => (
                  <option key={request.bookingId} value={request.bookingId}>
                    {request.bookingReference || 'No reference'}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="assignTechnicianId">Available Technician</label>
              <select
                id="assignTechnicianId"
                name="technicianId"
                value={assignTechnicianForm.technicianId}
                onChange={updateAssignForm}
                required
              >
                <option value="">Select technician</option>
                {selectedRequest && availableTechnicians.length === 0 && (
                  <option value="">No technician available for preferred time</option>
                )}
                {availableTechnicians.map((technician) => (
                  <option key={technician.technicianId} value={technician.technicianId}>
                    {getTechnicianName(technician)}
                  </option>
                ))}
              </select>
            </div>
            <Field
              label="Assigned Schedule"
              name="assignedSchedule"
              type="datetime-local"
              value={assignedSchedule}
              onChange={updateAssignForm}
              readOnly
              required
            />
            <div className="form-group">
              <label htmlFor="adminNotes">Admin Notes</label>
              <textarea
                id="adminNotes"
                name="adminNotes"
                maxLength="500"
                onChange={updateAssignForm}
                placeholder="Bring needed parts and confirm customer availability."
                value={assignTechnicianForm.adminNotes}
              />
            </div>
            <div className="actions">
              <button className="btn" disabled={!selectedRequest || availableTechnicians.length === 0} type="submit">Assign Technician</button>
            </div>
          </form>
          <div className="card">
            <h2>Request Preview</h2>
            {selectedRequest ? (
              <>
                <p><b>Reference:</b> {selectedRequest.bookingReference}</p>
                <p><b>Customer:</b> {selectedRequest.customerName || selectedRequest.customerId || 'Customer'}</p>
                <p><b>Device:</b> {[selectedRequest.deviceBrand, selectedRequest.deviceModel].filter(Boolean).join(' ') || 'Not set'}</p>
                <p><b>Issue:</b> {formatServiceName(selectedRequest.repairCategory)}</p>
                <p><b>Preferred:</b> {formatPreferredSchedule(selectedRequest)}</p>
                <p><b>Location:</b> {selectedRequest.fullAddress || 'Not set'}</p>
                <p><b>Available Technicians:</b> {availableTechnicians.length}</p>
                {selectedTechnician && (
                  <p><b>Technician Hours:</b> {formatTechnicianSchedule(selectedTechnician)}</p>
                )}
                <GoogleMapPreview title="Customer Location" bookingForm={selectedRequest} />
              </>
            ) : (
              <p>No approved request available for assignment.</p>
            )}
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
        onShowActionModal={onShowActionModal}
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
        <div className="card table-card"><h2>Repair Completion Reports</h2><table><thead><tr><th>Ref</th><th>Technician</th><th>Diagnosis</th><th>Rating</th></tr></thead><tbody><tr><td>BK-20260609020000</td><td>Tech Adrian</td><td>LCD screen damaged</td><td>5.0</td></tr></tbody></table></div>
      </>
    )
  }

  return (
    <>
      <PageHeader title="Dashboard" copy={`Dashboard module design for the admin user. Signed in as ${email || 'admin user'}.`} />
      <section className="admin-stats-grid mb">
        <div className="card stat admin-stat"><span>Total Bookings</span><strong>48</strong></div>
        <div className="card stat admin-stat"><span>Pending Requests</span><strong>12</strong></div>
        <div className="card stat admin-stat"><span>Available Technicians</span><strong>8</strong></div>
        <div className="card stat admin-stat"><span>Payments</span><strong>PHP 76K</strong></div>
      </section>
      <section className="admin-dashboard-grid">
        <div className="card admin-dashboard-card"><h2>Booking Analytics</h2><div className="chart">Monthly Booking Chart</div></div>
        <div className="card admin-dashboard-card"><h2>System Overview</h2><div className="timeline"><div className="step"><h3>Review Requests</h3><p>Check customer booking details.</p></div><div className="step"><h3>Assign Technician</h3><p>Select an available technician.</p></div><div className="step"><h3>Monitor Completion</h3><p>Review reports, payments, and feedback.</p></div></div></div>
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
  onShowActionModal,
  onUpdateTechnician,
}) {
  const isFormMode = technicianMode === 'add' || technicianMode === 'edit'
  const [technicianSearch, setTechnicianSearch] = useState('')
  const filteredTechnicians = technicians.filter((technician) => {
    const query = technicianSearch.trim().toLowerCase()

    if (!query) return true

    return [
      getTechnicianName(technician),
    ].some((value) => String(value || '').toLowerCase().includes(query))
  })
  const showValidationError = (text) => {
    onShowActionModal({ type: 'error', title: 'Validation Error', text })
  }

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

  function updateProfilePhoto(event) {
    const file = event.target.files?.[0]

    if (!file) {
      setTechnicianForm((current) => ({ ...current, profilePhoto: '' }))
      return
    }

    if (!file.type.startsWith('image/')) {
      showValidationError('Technician photo must be an image file.')
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      setTechnicianForm((current) => ({ ...current, profilePhoto: String(reader.result || '') }))
    }
    reader.readAsDataURL(file)
  }

  function toggleAvailabilityDay(day) {
    setTechnicianForm((current) => {
      const selectedDays = getSelectedTechnicianDays(current.availableDays)
      const availableHours = getTechnicianAvailabilityHours(current)
      const nextDays = selectedDays.includes(day)
        ? selectedDays.filter((selectedDay) => selectedDay !== day)
        : technicianAvailabilityDays.filter((availableDay) => selectedDays.includes(availableDay) || availableDay === day)
      const nextAvailableHours = { ...availableHours }

      if (nextDays.includes(day)) {
        nextAvailableHours[day] = nextAvailableHours[day] || { startTime: '', endTime: '' }
      } else {
        delete nextAvailableHours[day]
      }

      return {
        ...current,
        availableDays: nextDays.join(', '),
        availableHours: nextAvailableHours,
      }
    })
  }

  function updateAvailabilityTime(day, field, value) {
    setTechnicianForm((current) => {
      const availableHours = getTechnicianAvailabilityHours(current)
      const nextAvailableHours = {
        ...availableHours,
        [day]: {
          ...availableHours[day],
          [field]: value,
        },
      }
      const normalizedForm = normalizeTechnicianSchedule({
        ...current,
        availableHours: nextAvailableHours,
      })

      return normalizedForm
    })
  }

  function submitForm(event) {
    event.preventDefault()
    const selectedDays = getSelectedTechnicianDays(technicianForm.availableDays)
    const availableHours = getTechnicianAvailabilityHours(technicianForm)
    const requiredFields = [
      ['First name', technicianForm.firstName],
      ['Last name', technicianForm.lastName],
      ['Contact number', technicianForm.contactNumber],
      ['Area', technicianForm.area],
      ['Specialization', technicianForm.specialization],
      ['Available days', technicianForm.availableDays],
    ]
    if (technicianMode === 'add') {
      requiredFields.unshift(['Email', technicianForm.email])
    }

    const missingField = requiredFields.find(([, value]) => !String(value || '').trim())

    if (missingField) {
      showValidationError(`${missingField[0]} is required.`)
      return
    }

    if (String(technicianForm.firstName).trim().length > 50) {
      showValidationError('First name must be 50 characters or less.')
      return
    }

    if (String(technicianForm.lastName).trim().length > 50) {
      showValidationError('Last name must be 50 characters or less.')
      return
    }

    if (!/^\d{11}$/.test(String(technicianForm.contactNumber).trim())) {
      showValidationError('Contact number must be exactly 11 digits.')
      return
    }

    for (const day of selectedDays) {
      const daySchedule = availableHours[day] || {}

      if (!daySchedule.startTime || !daySchedule.endTime) {
        showValidationError(`${day} duty time from and duty time to are required.`)
        return
      }

      if (daySchedule.startTime >= daySchedule.endTime) {
        showValidationError(`${day} duty time to must be later than duty time from.`)
        return
      }
    }

    const normalizedTechnicianForm = normalizeTechnicianSchedule(technicianForm)

    if (technicianMode === 'edit') {
      onUpdateTechnician(normalizedTechnicianForm)
      return
    }

    onAddTechnician(normalizedTechnicianForm)
  }

  return (
    <>
      <section className="page-header booking-detail-header">
        <div>
          <h1>{isFormMode ? (technicianMode === 'edit' ? 'Edit Technician' : 'Add Technician') : 'Technicians'}</h1>
          <p>{isFormMode ? 'Complete technician profile and availability details.' : 'Search technician records or add a new technician.'}</p>
        </div>
        {isFormMode ? (
          <button className="btn btn-light table-action" type="button" onClick={() => setTechnicianMode('list')}>
            Back to Technicians
          </button>
        ) : (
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
        )}
      </section>

      {isFormMode && (
        <form className="card technician-form mb" onSubmit={submitForm}>
          <h2>{technicianMode === 'edit' ? 'Edit Technician' : 'Add Technician'}</h2>
          {technicianMode === 'add' && (
            <Field label="Email" name="email" type="email" value={technicianForm.email} onChange={updateForm} placeholder="technician@example.com" required />
          )}
          <div className="form-row">
            <Field label="First Name" name="firstName" value={technicianForm.firstName} onChange={updateForm} maxLength="50" required />
            <Field label="Last Name" name="lastName" value={technicianForm.lastName} onChange={updateForm} maxLength="50" required />
          </div>
          <div className="technician-photo-upload">
            <label htmlFor="profilePhoto">Technician Picture</label>
            <input id="profilePhoto" name="profilePhoto" type="file" accept="image/*" onChange={updateProfilePhoto} />
            {technicianForm.profilePhoto && (
              <img className="technician-photo-preview" src={technicianForm.profilePhoto} alt="Technician preview" />
            )}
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
                <span role="columnheader">Duty Time From</span>
                <span role="columnheader">Duty Time To</span>
              </div>
              {technicianAvailabilityDays.map((day) => {
                const checked = getSelectedTechnicianDays(technicianForm.availableDays).includes(day)
                const daySchedule = getTechnicianAvailabilityHours(technicianForm)[day] || {}
                const dayId = day.toLowerCase()

                return (
                  <div className="agency-hours-row" key={day} role="row">
                    <span className="agency-day" role="cell">{day}</span>
                    <label className="agency-open-check" htmlFor={`${dayId}-is-open`} role="cell">
                      <input id={`${dayId}-is-open`} type="checkbox" checked={checked} onChange={() => toggleAvailabilityDay(day)} />
                    </label>
                    <div role="cell">
                      <input
                        aria-label={`${day} duty time from`}
                        disabled={!checked}
                        name={`${dayId}StartTime`}
                        onChange={(event) => updateAvailabilityTime(day, 'startTime', event.target.value)}
                        required={checked}
                        type="time"
                        value={checked ? daySchedule.startTime || '' : ''}
                      />
                    </div>
                    <div role="cell">
                      <input
                        aria-label={`${day} duty time to`}
                        disabled={!checked}
                        name={`${dayId}EndTime`}
                        onChange={(event) => updateAvailabilityTime(day, 'endTime', event.target.value)}
                        required={checked}
                        type="time"
                        value={checked ? daySchedule.endTime || '' : ''}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
            <input name="availableDays" type="hidden" value={technicianForm.availableDays} required readOnly />
          </section>

          <div className="actions">
            <button className="btn" type="submit">Save</button>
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
          <TechnicianPhoto technician={selectedTechnician} />
          <DetailRow label="Name" value={getTechnicianName(selectedTechnician)} />
          <DetailRow label="Contact" value={selectedTechnician.contactNumber} />
          <DetailRow label="Area" value={selectedTechnician.area} />
          <DetailRow label="Specialization" value={selectedTechnician.specialization} />
          <DetailRow label="Schedule" value={formatTechnicianSchedule(selectedTechnician)} />
        </section>
      ) : !isFormMode && (
        <div className="card table-card">
          <div className="table-card-header technician-list-header">
            <div>
              <h2>Technician List</h2>
              <p>{filteredTechnicians.length} technician{filteredTechnicians.length === 1 ? '' : 's'} found.</p>
            </div>
            <div className="technician-search">
              <label htmlFor="technicianSearch">Search Technician</label>
              <input
                id="technicianSearch"
                name="technicianSearch"
                type="search"
                value={technicianSearch}
                onChange={(event) => setTechnicianSearch(event.target.value)}
                placeholder="Search technician name"
              />
            </div>
          </div>
          <table>
            <thead><tr><th>Name</th><th>Area</th><th>Available Schedule</th><th>Action</th></tr></thead>
            <tbody>
              {filteredTechnicians.length === 0 ? (
                <tr><td colSpan="4">No technicians found.</td></tr>
              ) : filteredTechnicians.map((technician) => (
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

function TechnicianPhoto({ technician }) {
  if (!technician?.profilePhoto) return null

  return (
    <div className="technician-view-photo">
      <img src={technician.profilePhoto} alt={`${getTechnicianName(technician)} profile`} />
    </div>
  )
}

function getTechnicianName(technician) {
  return [technician?.firstName, technician?.lastName].filter(Boolean).join(' ')
}

function formatTechnicianSchedule(technician) {
  const selectedDays = getSelectedTechnicianDays(technician?.availableDays)
  const availableHours = getTechnicianAvailabilityHours(technician)
  const sameHours = selectedDays.length > 0
    && selectedDays.every((day) => {
      const daySchedule = availableHours[day]
      const firstSchedule = availableHours[selectedDays[0]]
      return daySchedule?.startTime
        && daySchedule?.endTime
        && daySchedule.startTime === firstSchedule?.startTime
        && daySchedule.endTime === firstSchedule?.endTime
    })

  if (sameHours) {
    const firstSchedule = availableHours[selectedDays[0]]
    return `${formatTechnicianDayRange(selectedDays)} ${firstSchedule.startTime}-${firstSchedule.endTime}`
  }

  const formattedDays = selectedDays
    .map((day) => {
      const daySchedule = availableHours[day]

      if (!daySchedule?.startTime || !daySchedule?.endTime) return null
      return `${day} ${daySchedule.startTime}-${daySchedule.endTime}`
    })
    .filter(Boolean)

  if (formattedDays.length) {
    return formattedDays.join(', ')
  }

  return `${technician?.availableDays || 'No days set'} ${technician?.availableStartTime || '--:--'}-${technician?.availableEndTime || '--:--'}`
}

function formatTechnicianDayRange(selectedDays) {
  if (selectedDays.length === 1) return selectedDays[0]

  const indexes = selectedDays.map((day) => technicianAvailabilityDays.indexOf(day))
  const isConsecutive = indexes.every((index, itemIndex) => {
    if (itemIndex === 0) return index >= 0
    return index === indexes[itemIndex - 1] + 1
  })

  if (isConsecutive) {
    return `${selectedDays[0]} to ${selectedDays[selectedDays.length - 1]}`
  }

  return selectedDays.join(', ')
}

function getSelectedTechnicianDays(value) {
  const selectedDays = []

  String(value || '')
    .split(',')
    .map((day) => day.trim())
    .filter(Boolean)
    .forEach((part) => {
      const rangeMatch = part.match(/^([a-z]+)\s*(?:to|-)\s*([a-z]+)$/i)

      if (rangeMatch) {
        expandTechnicianDayRange(rangeMatch[1], rangeMatch[2]).forEach((day) => {
          if (!selectedDays.includes(day)) selectedDays.push(day)
        })
        return
      }

      const day = normalizeTechnicianDay(part)
      if (day && !selectedDays.includes(day)) selectedDays.push(day)
    })

  return technicianAvailabilityDays.filter((day) => selectedDays.includes(day))
}

function normalizeTechnicianDay(value) {
  const normalized = String(value || '').trim().toLowerCase()
  return technicianAvailabilityDays.find((day) => day.toLowerCase() === normalized) || ''
}

function expandTechnicianDayRange(startDay, endDay) {
  const start = technicianAvailabilityDays.indexOf(normalizeTechnicianDay(startDay))
  const end = technicianAvailabilityDays.indexOf(normalizeTechnicianDay(endDay))

  if (start < 0 || end < 0) return []
  if (start <= end) return technicianAvailabilityDays.slice(start, end + 1)

  return [
    ...technicianAvailabilityDays.slice(start),
    ...technicianAvailabilityDays.slice(0, end + 1),
  ]
}

function getBookingPreferredDateTimeLocal(booking) {
  if (!booking?.preferredDate || !booking?.preferredTime) return ''
  return `${booking.preferredDate}T${String(booking.preferredTime).slice(0, 5)}`
}

function getBookingPreferredDay(booking) {
  if (!booking?.preferredDate) return ''

  const date = new Date(`${booking.preferredDate}T00:00:00`)
  if (Number.isNaN(date.getTime())) return ''

  return calendarWeekDays[date.getDay()]
}

function isTechnicianAvailableForBooking(technician, booking) {
  const preferredDay = getBookingPreferredDay(booking)
  const preferredTime = booking?.preferredTime ? String(booking.preferredTime).slice(0, 5) : ''

  if (!preferredDay || !preferredTime) return false
  if (!getSelectedTechnicianDays(technician?.availableDays).includes(preferredDay)) return false

  const daySchedule = getTechnicianAvailabilityHours(technician)[preferredDay] || {}
  const startTime = daySchedule.startTime || ''
  const endTime = daySchedule.endTime || ''

  return Boolean(startTime && endTime && preferredTime >= startTime && preferredTime <= endTime)
}

function getTechnicianAvailabilityHours(technician) {
  const selectedDays = getSelectedTechnicianDays(technician?.availableDays)
  let availableHours = technician?.availableHours || {}

  if (typeof availableHours === 'string') {
    try {
      availableHours = JSON.parse(availableHours)
    } catch {
      availableHours = {}
    }
  }

  const normalizedHours = { ...availableHours }

  selectedDays.forEach((day) => {
    const daySchedule = normalizedHours[day] || {}
    normalizedHours[day] = {
      startTime: daySchedule.startTime || (technician?.availableStartTime ? String(technician.availableStartTime).slice(0, 5) : ''),
      endTime: daySchedule.endTime || (technician?.availableEndTime ? String(technician.availableEndTime).slice(0, 5) : ''),
    }
  })

  return normalizedHours
}

function normalizeTechnicianSchedule(technician) {
  const selectedDays = getSelectedTechnicianDays(technician.availableDays)
  const availableHours = getTechnicianAvailabilityHours(technician)
  const firstDaySchedule = availableHours[selectedDays[0]] || {}

  return {
    ...technician,
    availableHours,
    availableStartTime: firstDaySchedule.startTime || '',
    availableEndTime: firstDaySchedule.endTime || '',
  }
}

function technicianToForm(technician) {
  return normalizeTechnicianSchedule({
    ...initialTechnicianForm,
    ...technician,
    availabilityStatus: technician.availabilityStatus || 'AVAILABLE',
    availableStartTime: technician.availableStartTime ? String(technician.availableStartTime).slice(0, 5) : '',
    availableEndTime: technician.availableEndTime ? String(technician.availableEndTime).slice(0, 5) : '',
  })
}

function TechnicianModule({
  module,
  bookings,
  bookingsLoading,
  technician,
  email,
  selectedBooking,
  onRepairReportSubmit,
  onSelectBooking,
  onStatusChange,
  onViewBooking,
}) {
  const [repairReport, setRepairReport] = useState({
    diagnosis: '',
    repairNotes: '',
    partsReplaced: '',
    serviceCost: '',
  })
  const assignedBookings = bookings.filter(isAssignedTechnicianJob)
  const sortedBookings = [...assignedBookings].sort(compareBookingsByAssignedSchedule)
  const activeBooking = selectedBooking && isAssignedTechnicianJob(selectedBooking)
    ? selectedBooking
    : sortedBookings[0] || null
  const assignedCount = sortedBookings.length
  const completedCount = bookings.filter((booking) => String(booking.bookingStatus || '').toUpperCase() === 'COMPLETED').length
  const todayCount = sortedBookings.filter(isBookingScheduledToday).length
  const technicianName = getTechnicianName(technician) || email || 'technician user'

  function selectBooking(event) {
    const booking = sortedBookings.find((item) => item.bookingId === event.target.value) || null
    onSelectBooking(booking)
  }

  function updateRepairReport(event) {
    const { name, value } = event.target
    setRepairReport((current) => ({ ...current, [name]: value }))
  }

  function submitRepairReport(event) {
    event.preventDefault()
    onRepairReportSubmit(repairReport)
  }

  if (module === 'assigned-jobs') {
    return (
      <>
        <PageHeader title="Assigned Jobs" copy="Review assigned booking references, customer issues, schedules, locations, and status." />
        <div className="card table-card">
          <div className="table-card-header">
            <div>
              <h2>Assigned Jobs</h2>
              <p>{sortedBookings.length} assigned job{sortedBookings.length === 1 ? '' : 's'} found.</p>
            </div>
          </div>
          <table>
            <thead><tr><th>Reference</th><th>Customer Name</th><th>Issue</th><th>Schedule</th><th>Location</th><th>Status</th></tr></thead>
            <tbody>
              {bookingsLoading ? (
                <tr><td colSpan="6">Loading assigned jobs...</td></tr>
              ) : sortedBookings.length > 0 ? sortedBookings.map((booking) => (
                <tr key={booking.bookingId || booking.bookingReference}>
                  <td>
                    <button className="reference-link" type="button" onClick={() => onViewBooking(booking)}>
                      {booking.bookingReference || 'No reference'}
                    </button>
                  </td>
                  <td>{getBookingCustomerName(booking)}</td>
                  <td>{formatServiceName(booking.repairCategory)}</td>
                  <td>{formatAssignedSchedule(booking)}</td>
                  <td className="wrap-cell">{booking.fullAddress || 'Not set'}</td>
                  <td><span className={`badge ${statusClass(booking.bookingStatus)}`}>{formatServiceName(booking.bookingStatus || 'ASSIGNED')}</span></td>
                </tr>
              )) : (
                <tr><td colSpan="6">No assigned jobs yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </>
    )
  }

  if (module === 'customer-details') {
    return (
      <>
        <PageHeader title="Customer Details" copy="Open contact, device, repair issue, and preferred schedule details for the selected job." />
        <BookingSelector bookings={sortedBookings} selectedBooking={activeBooking} onChange={selectBooking} />
        <section className="grid-2">
          <div className="card booking-detail-card">
            <h2>Customer Details</h2>
            {activeBooking ? (
              <>
                <DetailRow label="Name" value={getBookingCustomerName(activeBooking)} />
                <DetailRow label="Contact Number" value={activeBooking.customerContactNumber || 'Not available'} />
                <DetailRow label="Complete Address" value={activeBooking.fullAddress || 'Not set'} />
                <DetailRow label="Reference" value={activeBooking.bookingReference || 'No reference'} />
                <DetailRow label="Status" value={<span className={`badge ${statusClass(activeBooking.bookingStatus)}`}>{formatServiceName(activeBooking.bookingStatus || 'ASSIGNED')}</span>} />
              </>
            ) : (
              <p>No assigned job selected.</p>
            )}
          </div>
          <div className="card booking-detail-card">
            <h2>Device and Repair Issue</h2>
            {activeBooking ? (
              <>
                <DetailRow label="Device Brand" value={activeBooking.deviceBrand || 'Not set'} />
                <DetailRow label="Device Model" value={activeBooking.deviceModel || 'Not set'} />
                <DetailRow label="Repair Issue" value={formatServiceName(activeBooking.repairCategory)} />
                <DetailRow label="Issue Description" value={activeBooking.issueDescription || 'Not provided'} />
                <DetailRow label="Preferred Schedule" value={formatPreferredSchedule(activeBooking)} />
                <DetailRow label="Payment Method" value={formatServiceName(activeBooking.paymentMethod || 'CASH')} />
              </>
            ) : (
              <p>Select an assigned job to view repair details.</p>
            )}
          </div>
        </section>
      </>
    )
  }

  if (module === 'navigation') {
    return (
      <>
        <PageHeader title="Navigation" copy="Use the pinned customer address and Google Maps destination before the home service visit." />
        <BookingSelector bookings={sortedBookings} selectedBooking={activeBooking} onChange={selectBooking} />
        <section className="grid-2">
          <div className="card booking-detail-card">
            <h2>Navigation Details</h2>
            {activeBooking ? (
              <>
                <DetailRow label="Reference" value={activeBooking.bookingReference || 'No reference'} />
                <DetailRow label="Customer" value={getBookingCustomerName(activeBooking)} />
                <DetailRow label="Destination" value={activeBooking.fullAddress || 'Not set'} />
                <DetailRow label="Schedule" value={formatAssignedSchedule(activeBooking)} />
              </>
            ) : (
              <p>No assigned location available.</p>
            )}
          </div>
          {activeBooking ? (
            <GoogleMapPreview title="Technician Route" bookingForm={activeBooking} />
          ) : (
            <div className="card"><p>Select an assigned job to show the route map.</p></div>
          )}
        </section>
      </>
    )
  }

  if (module === 'repair-report') {
    return (
      <>
        <PageHeader title="Repair Report" copy="Record diagnosis, repair notes, parts replaced, and service cost for admin review." />
        <BookingSelector bookings={sortedBookings} selectedBooking={activeBooking} onChange={selectBooking} />
        <form className="card" onSubmit={submitRepairReport}>
          <h2>Repair Report Form</h2>
          {activeBooking ? (
            <p><b>Selected Job:</b> {activeBooking.bookingReference || 'No reference'} - {getBookingCustomerName(activeBooking)}</p>
          ) : (
            <p>Select an assigned job before submitting a report.</p>
          )}
          <div className="grid-2 compact-grid">
            <div>
              <label htmlFor="diagnosis">Diagnosis</label>
              <textarea id="diagnosis" name="diagnosis" value={repairReport.diagnosis} onChange={updateRepairReport} placeholder="LCD screen damaged..." required />
            </div>
            <div>
              <label htmlFor="repairNotes">Repair Notes</label>
              <textarea id="repairNotes" name="repairNotes" value={repairReport.repairNotes} onChange={updateRepairReport} placeholder="Replaced LCD and tested touch response..." required />
            </div>
          </div>
          <div className="grid-2 compact-grid">
            <Field label="Parts Replaced" name="partsReplaced" value={repairReport.partsReplaced} onChange={updateRepairReport} placeholder="LCD Screen" required />
            <Field label="Service Cost" name="serviceCost" value={repairReport.serviceCost} onChange={updateRepairReport} placeholder="PHP 1,500.00" required />
          </div>
          <div className="actions">
            <button className="btn" disabled={!activeBooking || String(activeBooking.bookingStatus || '').toUpperCase() !== 'ON_THE_WAY'} type="submit">Submit Report</button>
          </div>
        </form>
      </>
    )
  }

  if (module === 'status') {
    return (
      <>
        <PageHeader title="Status" copy="Review job progress and mark assigned repair work as completed." />
        <BookingSelector bookings={sortedBookings} selectedBooking={activeBooking} onChange={selectBooking} />
        <section className="grid-2">
          <div className="card">
            <h2>Update Job Status</h2>
            {activeBooking ? (
              <>
                <DetailRow label="Booking Reference" value={activeBooking.bookingReference || 'No reference'} />
                <DetailRow label="Current Status" value={<span className={`badge ${statusClass(activeBooking.bookingStatus)}`}>{formatServiceName(activeBooking.bookingStatus || 'ASSIGNED')}</span>} />
                <DetailRow label="Customer" value={getBookingCustomerName(activeBooking)} />
                <DetailRow label="Schedule" value={formatAssignedSchedule(activeBooking)} />
                <div className="actions">
                  <button
                    className="btn btn-light"
                    disabled={String(activeBooking.bookingStatus || '').toUpperCase() !== 'ASSIGNED'}
                    type="button"
                    onClick={() => onStatusChange(activeBooking, 'ON_THE_WAY')}
                  >
                    Going to Customer House
                  </button>
                  <button
                    className="btn"
                    disabled={String(activeBooking.bookingStatus || '').toUpperCase() !== 'ON_THE_WAY'}
                    type="button"
                    onClick={() => onStatusChange(activeBooking, 'COMPLETED')}
                  >
                    Mark as Completed
                  </button>
                </div>
              </>
            ) : (
              <p>No assigned job selected.</p>
            )}
          </div>
          <div className="card">
            <h2>Status Timeline</h2>
            <div className="timeline">
              <div className="step"><h3>Assigned</h3><p>Job assigned by admin.</p></div>
              <div className="step"><h3>On The Way</h3><p>Technician is going to the customer house.</p></div>
              <div className="step"><h3>Home Repair</h3><p>Diagnosis and repair are performed at the customer address.</p></div>
              <div className="step"><h3>Completed</h3><p>Repair report submitted and job marked completed.</p></div>
            </div>
          </div>
        </section>
      </>
    )
  }

  return (
    <>
      <PageHeader title="Dashboard" copy={`Technician dashboard for assigned home repair jobs. Signed in as ${technicianName}.`} />
      <section className="grid-4 mb">
        <div className="card stat"><strong>{sortedBookings.length}</strong><span>Total Jobs</span></div>
        <div className="card stat"><strong>{assignedCount}</strong><span>Assigned</span></div>
        <div className="card stat"><strong>{todayCount}</strong><span>Today</span></div>
        <div className="card stat"><strong>{completedCount}</strong><span>Completed</span></div>
      </section>
      <section className="grid-2">
        <div className="card booking-detail-card">
          <h2>Current Job</h2>
          {activeBooking ? (
            <>
              <DetailRow label="Reference" value={activeBooking.bookingReference || 'No reference'} />
              <DetailRow label="Customer" value={getBookingCustomerName(activeBooking)} />
              <DetailRow label="Issue" value={formatServiceName(activeBooking.repairCategory)} />
              <DetailRow label="Location" value={activeBooking.fullAddress || 'Not set'} />
              <DetailRow label="Schedule" value={formatAssignedSchedule(activeBooking)} />
              <DetailRow label="Status" value={<span className={`badge ${statusClass(activeBooking.bookingStatus)}`}>{formatServiceName(activeBooking.bookingStatus || 'ASSIGNED')}</span>} />
            </>
          ) : (
            <p>{bookingsLoading ? 'Loading assigned jobs...' : 'No assigned job yet.'}</p>
          )}
        </div>
        {activeBooking ? (
          <GoogleMapPreview title="Route Preview" bookingForm={activeBooking} />
        ) : (
          <div className="card"><h2>Route Preview</h2><p>No assigned customer location available.</p></div>
        )}
      </section>
    </>
  )
}

function BookingSelector({ bookings, selectedBooking, onChange }) {
  if (!bookings.length) return null

  return (
    <div className="card mb">
      <div className="form-group">
        <label htmlFor="technicianBookingSelect">Booking Reference</label>
        <select id="technicianBookingSelect" value={selectedBooking?.bookingId || ''} onChange={onChange}>
          {bookings.map((booking) => (
            <option key={booking.bookingId || booking.bookingReference} value={booking.bookingId}>
              {booking.bookingReference || 'No reference'}
            </option>
          ))}
        </select>
      </div>
    </div>
  )
}

function getBookingCustomerName(booking) {
  return booking?.customerName || 'Customer name unavailable'
}

function getCustomerBookingTechnicianName(booking) {
  const status = String(booking?.bookingStatus || '').toUpperCase()

  if (!['ASSIGNED', 'ON_THE_WAY'].includes(status)) {
    return 'Pending assignment'
  }

  return booking?.technicianName || 'Pending assignment'
}

function isAssignedTechnicianJob(booking) {
  return ['ASSIGNED', 'ON_THE_WAY'].includes(String(booking?.bookingStatus || '').toUpperCase())
}

function formatAssignedSchedule(booking) {
  if (booking?.assignedSchedule) return formatDateTime(booking.assignedSchedule)
  return formatPreferredSchedule(booking)
}

function compareBookingsByAssignedSchedule(first, second) {
  const firstTime = getAssignedScheduleTime(first)
  const secondTime = getAssignedScheduleTime(second)
  return firstTime - secondTime
}

function getAssignedScheduleTime(booking) {
  if (booking?.assignedSchedule) {
    const timestamp = Date.parse(booking.assignedSchedule)
    if (Number.isFinite(timestamp)) return timestamp
  }

  return getPreferredScheduleTime(booking)
}

function isBookingScheduledToday(booking) {
  const scheduleTime = getAssignedScheduleTime(booking)
  if (!scheduleTime) return false

  const scheduledDate = new Date(scheduleTime)
  const today = new Date()

  return scheduledDate.getFullYear() === today.getFullYear()
    && scheduledDate.getMonth() === today.getMonth()
    && scheduledDate.getDate() === today.getDate()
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
              <p><b>Status:</b> <span className={`badge ${statusClass(currentBooking.bookingStatus)}`}>{formatServiceName(currentBooking.bookingStatus)}</span></p>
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
  onPinLocation,
  onSearchLocation,
  onSelectLocation,
  onSubmit,
}) {
  const isEdit = mode === 'edit'
  const minimumBookingDate = getTomorrowDateInputValue()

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
                <option value="Techno">Techno</option>
                <option value="Infinix">Infinix</option>
                <option value="HONOR">HONOR</option>
                <option value="Huawei">Huawei</option>
                <option value="Realme">Realme</option>
                <option value="Sony">Sony</option>
                <option value="Google Pixel">Google Pixel</option>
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
              <input id="preferredDate" min={minimumBookingDate} name="preferredDate" type="date" value={bookingForm.preferredDate} onChange={onChange} required />
            </div>
            <div className="form-group">
              <label htmlFor="preferredTime">Time</label>
              <input id="preferredTime" name="preferredTime" type="time" value={bookingForm.preferredTime} onChange={onChange} required />
            </div>
          </div>

          <section className="payment-method-section">
            <h3>Payment Method</h3>
            <div className="payment-options">
              <label className="radio-label">
                <input checked={bookingForm.paymentMethod === 'CASH'} name="paymentMethod" type="radio" value="CASH" onChange={onChange} required />
                Cash
              </label>
              <label className="radio-label">
                <input checked={bookingForm.paymentMethod === 'GCASH'} name="paymentMethod" type="radio" value="GCASH" onChange={onChange} required />
                GCash
              </label>
              <label className="radio-label">
                <input checked={bookingForm.paymentMethod === 'BANK_TRANSFER'} name="paymentMethod" type="radio" value="BANK_TRANSFER" onChange={onChange} required />
                Bank Transfer
              </label>
            </div>
          </section>

          <section className="location-section">
            <div className="location-left">
              <h3>Mapbox Pinned Location</h3>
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
                <label htmlFor="mapSearch">Pinned Location / Mapbox Search</label>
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
              <MapboxMapPreview
                title="Map Preview"
                bookingForm={bookingForm}
                customer={customer}
                onPinLocation={onPinLocation}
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

function MapboxMapPreview({ title, bookingForm, customer, onPinLocation, useAddressFallback = true }) {
  const location = getMapboxLocation(bookingForm, customer, useAddressFallback)
  const searchUrl = getMapboxSearchUrl(bookingForm, customer, useAddressFallback)

  return (
    <div className="map-card">
      <div className="map-header">
        <div>
          <h2>{title}</h2>
          <p>Pin Customer Location with Mapbox.</p>
        </div>
        <a className="btn btn-light map-link" href={searchUrl} target="_blank" rel="noreferrer">
          Open Map
        </a>
      </div>
      {mapboxAccessToken ? (
        <InteractiveMapboxMap location={location} onPinLocation={onPinLocation} />
      ) : (
        <div className="mapbox-map mapbox-placeholder" role="img" aria-label="Mapbox customer location pin">
          <strong>Mapbox preview needs an access token.</strong>
          <span>Add VITE_MAPBOX_ACCESS_TOKEN to your environment to render the map preview.</span>
        </div>
      )}
    </div>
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
          <p>View customer location with Google Maps.</p>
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

function InteractiveMapboxMap({ location, onPinLocation }) {
  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const markerRef = useRef(null)
  const onPinLocationRef = useRef(onPinLocation)
  const longitude = Number(location.longitude)
  const latitude = Number(location.latitude)
  const initialCenterRef = useRef([longitude, latitude])

  useEffect(() => {
    onPinLocationRef.current = onPinLocation
  }, [onPinLocation])

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return undefined

    let cancelled = false

    import('mapbox-gl').then(({ default: mapboxgl }) => {
      if (cancelled || !containerRef.current) return

      mapboxgl.accessToken = mapboxAccessToken

      const map = new mapboxgl.Map({
        center: initialCenterRef.current,
        container: containerRef.current,
        style: 'mapbox://styles/mapbox/streets-v12',
        zoom: 14,
      })
      const marker = new mapboxgl.Marker({ draggable: Boolean(onPinLocationRef.current) })
        .setLngLat(initialCenterRef.current)
        .addTo(map)

      map.addControl(new mapboxgl.NavigationControl(), 'top-right')

      function updatePinnedLocation(lngLat) {
        if (!onPinLocationRef.current) return

        onPinLocationRef.current({
          latitude: lngLat.lat.toFixed(6),
          longitude: lngLat.lng.toFixed(6),
        })
      }

      if (onPinLocationRef.current) {
        map.on('click', (event) => {
          marker.setLngLat(event.lngLat)
          updatePinnedLocation(event.lngLat)
        })

        marker.on('dragend', () => {
          updatePinnedLocation(marker.getLngLat())
        })
      }

      mapRef.current = map
      markerRef.current = marker
    })

    return () => {
      cancelled = true
      markerRef.current?.remove()
      mapRef.current?.remove()
      markerRef.current = null
      mapRef.current = null
    }
  }, [])

  useEffect(() => {
    if (!mapRef.current || !markerRef.current) return

    markerRef.current.setLngLat([longitude, latitude])
    mapRef.current.flyTo({
      center: [longitude, latitude],
      essential: true,
      zoom: Math.max(mapRef.current.getZoom(), 14),
    })
  }, [latitude, longitude])

  return (
    <div
      className="mapbox-map mapbox-interactive"
      ref={containerRef}
      role="application"
      aria-label="Mapbox customer location pin"
    />
  )
}

function MyBookingsPage({ bookings, onDeleteBooking, onEditBooking, onViewBooking }) {
  const sortedBookings = [...bookings].sort(compareBookingsByUpdatedDate)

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
            ) : sortedBookings.map((booking) => {
              const canModify = isPendingBooking(booking)

              return (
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
                  <td>{getCustomerBookingTechnicianName(booking)}</td>
                  <td><span className={`badge ${statusClass(booking.bookingStatus)}`}>{formatServiceName(booking.bookingStatus)}</span></td>
                  <td className="table-actions">
                    <button
                      aria-label={`Edit booking ${booking.bookingReference}`}
                      className="icon-action"
                      disabled={!canModify}
                      title={canModify ? 'Edit booking' : 'Only pending bookings can be edited'}
                      type="button"
                      onClick={() => onEditBooking(booking)}
                    >
                      ✎
                    </button>
                    <button
                      aria-label={`Delete booking ${booking.bookingReference}`}
                      className="icon-action danger"
                      disabled={!canModify}
                      title={canModify ? 'Delete booking' : 'Only pending bookings can be deleted'}
                      type="button"
                      onClick={() => onDeleteBooking(booking)}
                    >
                      <TrashIcon />
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </>
  )
}

function compareBookingsByUpdatedDate(first, second) {
  const firstTime = getBookingUpdatedTime(first)
  const secondTime = getBookingUpdatedTime(second)

  return secondTime - firstTime
}

function getBookingUpdatedTime(booking) {
  const timestamp = Date.parse(booking?.updatedAt || booking?.createdAt || '')

  return Number.isFinite(timestamp) ? timestamp : 0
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
  const date = formatDisplayDate(booking?.preferredDate)
  const time = booking?.preferredTime ? String(booking.preferredTime).slice(0, 5) : 'Not set'
  return `${date} ${time}`
}

function formatDisplayDate(value) {
  if (!value) return 'Not set'

  const [year, month, day] = String(value).split('-').map(Number)
  if (!year || !month || !day) return String(value)

  const date = new Date(year, month - 1, day)
  return date.toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function isPendingBooking(booking) {
  return String(booking?.bookingStatus || '').toUpperCase() === 'PENDING'
}

function getPendingRepairRequests(bookings = []) {
  return bookings
    .filter((booking) => String(booking.bookingStatus || '').toUpperCase() === 'PENDING')
    .sort((first, second) => getPreferredScheduleTime(second) - getPreferredScheduleTime(first))
}

function getAssignableRepairRequests(bookings = []) {
  return bookings
    .filter((booking) => String(booking.bookingStatus || '').toUpperCase() === 'APPROVED')
    .sort((first, second) => getPreferredScheduleTime(second) - getPreferredScheduleTime(first))
}

function formatServiceName(value) {
  return String(value || '')
    .toLowerCase()
    .split('_')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

function AdminRepairRequestDetailsPage({ request, onBack }) {
  if (!request) {
    return (
      <>
        <section className="page-header booking-detail-header">
          <div>
            <h1>Repair Request Details</h1>
            <p>Select a repair request to view full details.</p>
          </div>
          <button className="btn btn-light table-action" type="button" onClick={onBack}>
            Back to Repair Request
          </button>
        </section>

        <div className="card">
          <p>No repair request selected.</p>
        </div>
      </>
    )
  }

  const mapBooking = {
    latitude: request.latitude,
    longitude: request.longitude,
    fullAddress: request.fullAddress,
  }

  return (
    <>
      <section className="page-header booking-detail-header">
        <div>
          <h1>Repair Request Details</h1>
          <p>Full pending request information for {request.bookingReference || 'selected request'}.</p>
        </div>
        <button className="btn btn-light table-action" type="button" onClick={onBack}>
          Back to Repair Request
        </button>
      </section>

      <section className="grid-2">
        <div className="card booking-detail-card">
          <h2>Customer Information</h2>
          <DetailRow label="Customer" value={request.customerName || request.customerId || 'Customer'} />
          <DetailRow label="Contact Number" value={request.customerContactNumber || 'Not available'} />
          <DetailRow label="Complete Address" value={request.fullAddress || 'Not set'} />
        </div>

        <div className="card booking-detail-card">
          <h2>Repair Request</h2>
          <DetailRow label="Reference" value={request.bookingReference} />
          <DetailRow label="Status" value={<span className={`badge ${statusClass(request.bookingStatus)}`}>{formatServiceName(request.bookingStatus || 'PENDING')}</span>} />
          <DetailRow label="Device Type" value={request.deviceBrand} />
          <DetailRow label="Device Model" value={request.deviceModel} />
          <DetailRow label="Repair Issue" value={formatServiceName(request.repairCategory)} />
          <DetailRow label="Issue Description" value={request.issueDescription || 'Not provided'} />
          <DetailRow label="Payment Method" value={formatServiceName(request.paymentMethod || 'CASH')} />
          <DetailRow label="Preferred Schedule" value={formatPreferredSchedule(request)} />
          <DetailRow label="Created At" value={formatDateTime(request.createdAt)} />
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
          <DetailRow label="Status" value={<span className={`badge ${statusClass(booking.bookingStatus)}`}>{formatServiceName(booking.bookingStatus || 'PENDING')}</span>} />
          <DetailRow label="Device Type" value={booking.deviceBrand} />
          <DetailRow label="Device Model" value={booking.deviceModel} />
          <DetailRow label="Repair Issue" value={formatServiceName(booking.repairCategory)} />
          <DetailRow label="Payment Method" value={formatServiceName(booking.paymentMethod || 'CASH')} />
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
        <MapboxMapPreview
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

function FeedbackPage({ bookings, feedbackForm, feedbackLoadError, feedbacks, loading, onChange, onRatingChange, onSubmit }) {
  const completedBookings = bookings.filter((booking) => String(booking.bookingStatus).toUpperCase() === 'COMPLETED')
  const feedbackBookingIds = new Set(feedbacks.map((feedback) => feedback.bookingId))
  const availableBookings = completedBookings.filter((booking) => !feedbackBookingIds.has(booking.bookingId))
  const selectedBooking = completedBookings.find((booking) => booking.bookingId === feedbackForm.bookingId)

  return (
    <>
      <section className="page-header">
        <h1>Feedback</h1>
        <p>Rate completed home repair bookings and review submitted feedback.</p>
      </section>

      <section className="grid-2">
        <form className="card" onSubmit={onSubmit}>
          <h2>Rating and Feedback</h2>
          <p>Select a completed booking before submitting feedback.</p>
          <div className="form-group">
            <label htmlFor="feedbackBookingId">Completed Booking</label>
            <select id="feedbackBookingId" name="bookingId" value={feedbackForm.bookingId} onChange={onChange} required>
              <option value="">Select completed booking</option>
              {availableBookings.map((booking) => (
                <option key={booking.bookingId} value={booking.bookingId}>
                  {booking.bookingReference || booking.bookingId} - {formatServiceName(booking.repairCategory)}
                </option>
              ))}
            </select>
          </div>
          {selectedBooking && (
            <div className="feedback-booking-summary">
              <p><b>Technician:</b> {getCustomerBookingTechnicianName(selectedBooking)}</p>
              <p><b>Completed Service:</b> {formatServiceName(selectedBooking.repairCategory)}</p>
            </div>
          )}
          <div className="form-group">
            <span className="field-label">Rating</span>
            <div className="rating-stars" role="radiogroup" aria-label="Feedback rating">
              {[1, 2, 3, 4, 5].map((rating) => (
                <button
                  aria-checked={Number(feedbackForm.rating) === rating}
                  aria-label={`${rating} star${rating === 1 ? '' : 's'}`}
                  className={rating <= Number(feedbackForm.rating) ? 'active' : ''}
                  key={rating}
                  onClick={() => onRatingChange(rating)}
                  role="radio"
                  type="button"
                >
                  ★
                </button>
              ))}
            </div>
          </div>
          <div className="form-group">
            <label htmlFor="feedbackComment">Feedback Comment</label>
            <textarea
              id="feedbackComment"
              maxLength="500"
              name="comment"
              onChange={onChange}
              placeholder="Write your feedback..."
              required
              value={feedbackForm.comment}
            />
          </div>
          <div className="actions"><button className="btn" type="submit" disabled={loading || availableBookings.length === 0}>{loading ? 'Submitting...' : 'Submit Feedback'}</button></div>
          {completedBookings.length === 0 && <p>No completed bookings are ready for feedback.</p>}
          {completedBookings.length > 0 && availableBookings.length === 0 && <p>Feedback has already been submitted for all completed bookings.</p>}
        </form>
        <div className="card">
          <h2>Feedback History</h2>
          {feedbackLoadError ? (
            <p className="inline-error">{feedbackLoadError}</p>
          ) : feedbacks.length === 0 ? (
            <p>No feedback submitted yet.</p>
          ) : feedbacks.map((feedback) => (
            <div className="feedback-history-item" key={feedback.feedbackId || feedback.bookingId}>
              <p><b>Reference:</b> {feedback.bookingReference || feedback.bookingId}</p>
              <p><b>Service:</b> {formatServiceName(feedback.repairCategory)}</p>
              <p><b>Technician:</b> {feedback.technicianName || 'Technician unavailable'}</p>
              <p><b>Rating:</b> {'★'.repeat(Number(feedback.rating || 0))}</p>
              <p>{feedback.comment}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  )
}

function ProfilePage({ customerName, email, loading, onChange, onSubmit, profileForm }) {
  return (
    <>
      <section className="page-header">
        <h1>Profile</h1>
        <p>Update your customer contact details and home service address.</p>
      </section>

      <section className="grid-2">
        <div className="card profile">
          <div className="avatar">C</div>
          <div>
            <h2>Customer Profile</h2>
            <p>{customerName}</p>
          </div>
        </div>
        <form className="card" onSubmit={onSubmit}>
          <h2>Account Information</h2>
          <div className="form-row">
            <Field label="First Name" name="firstName" value={profileForm.firstName} onChange={onChange} maxLength="50" required />
            <Field label="Last Name" name="lastName" value={profileForm.lastName} onChange={onChange} maxLength="50" required />
          </div>
          <Field label="Email" name="profileEmail" value={email || ''} readOnly />
          <Field label="Contact Number" name="contactNumber" value={profileForm.contactNumber} onChange={onChange} inputMode="numeric" maxLength="11" minLength="11" pattern="[0-9]{11}" required />
          <Field label="Address" name="address" value={profileForm.address} onChange={onChange} required />
          <div className="actions"><button className="btn" type="submit" disabled={loading}>{loading ? 'Saving...' : 'Save Profile'}</button></div>
        </form>
      </section>
    </>
  )
}

function statusClass(status) {
  const normalized = String(status || '').toLowerCase()

  if (normalized === 'completed') return 'completed'
  if (normalized === 'on_the_way') return 'on-the-way'
  if (normalized === 'assigned') return 'assigned'
  if (normalized === 'approved') return 'approved'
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

function TrashIcon() {
  return (
    <svg aria-hidden="true" className="trash-icon" focusable="false" viewBox="0 0 24 24">
      <path d="M9 3h6l1 2h4v2H4V5h4l1-2z" />
      <path d="M6 9h12l-1 12H7L6 9zm4 2v8h2v-8h-2zm4 0v8h2v-8h-2z" />
    </svg>
  )
}

function CheckIcon() {
  return (
    <svg aria-hidden="true" className="button-icon" focusable="false" viewBox="0 0 24 24">
      <path d="M9.2 16.6 4.9 12.3l1.4-1.4 2.9 2.9 8.5-8.5 1.4 1.4-9.9 9.9z" />
    </svg>
  )
}

function ActionModal({ modal, onClose }) {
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

function ForcePasswordChangeModal({ error, form, loading, onChange, onSubmit }) {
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
        <p>Create a new password before continuing to your technician dashboard.</p>
        {error && <div className="force-password-error">{error}</div>}
        <Field
          label="New Password"
          name="newPassword"
          type="password"
          value={form.newPassword}
          onChange={onChange}
          placeholder="Enter new password"
          required
        />
        <Field
          label="Confirm Password"
          name="confirmPassword"
          type="password"
          value={form.confirmPassword}
          onChange={onChange}
          placeholder="Confirm new password"
          required
        />
        <button className="btn" type="submit" disabled={loading}>
          {loading ? 'Saving...' : 'Save Password'}
        </button>
      </form>
    </div>
  )
}

function ConfirmationModal({ modal, onCancel, onConfirm }) {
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

export default App
