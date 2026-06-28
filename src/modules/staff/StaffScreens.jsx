import React, { useCallback, useEffect, useState } from 'react'
import {
  assignTechnicianToBooking,
  createTechnician,
  deleteTechnician,
  getAllBookings,
  getTechnicianBookings,
  getTechnicians,
  isUnauthorizedError,
  updateAdminBooking,
  updateBookingPaymentStatus,
  updateBookingStatus,
  updateTechnician,
} from '../../api'
import { ActionModal, CheckIcon, ConfirmationModal, ContactNumberField, DetailRow, EditIcon, Field, PageHeader, StatusMessage } from '../shared/SharedUi'
import { GoogleMapPreview } from '../customer/CustomerScreens'
import {
  compareBookingsByAssignedSchedule,
  compareBookingsByUpdatedDate,
  formatAssignedSchedule,
  formatDateTime,
  formatPreferredSchedule,
  formatServiceName,
  getAssignableRepairRequests,
  getBookingCustomerName,
  getGoogleMapsSearchUrl,
  isAssignedTechnicianJob,
  isBookingScheduledToday,
  statusClass,
} from '../../stores/customerBookingStore'
import { getSessionExpiryDelay, isSessionExpired } from '../../stores/sessionStore'
import {
  formatTechnicianSchedule,
  getBookingPreferredDateTimeLocal,
  getSelectedTechnicianDays,
  getTechnicianAvailabilityHours,
  getTechnicianName,
  initialAssignTechnicianForm,
  initialTechnicianForm,
  isTechnicianAvailableForBooking,
  normalizeTechnicianSchedule,
  technicianAvailabilityDays,
  technicianToForm,
} from '../../stores/technicianStore'

const halfHourTimeOptions = Array.from({ length: 48 }, (_, index) => {
  const hour = String(Math.floor(index / 2)).padStart(2, '0')
  const minute = index % 2 === 0 ? '00' : '30'
  return `${hour}:${minute}`
})

function SidebarIcon({ module }) {
  const paths = {
    dashboard: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="2" />
        <rect x="14" y="3" width="7" height="7" rx="2" />
        <rect x="3" y="14" width="7" height="7" rx="2" />
        <rect x="14" y="14" width="7" height="7" rx="2" />
      </>
    ),
    'repair-requests': (
      <>
        <rect x="5" y="3" width="14" height="18" rx="2" />
        <path d="M9 8h6M9 12h6M9 16h4" />
      </>
    ),
    'assign-technician': (
      <>
        <circle cx="8" cy="7" r="3" />
        <path d="M3 20c.8-4.2 2.5-6.2 5-6.2 1.7 0 3 .8 4 2.4" />
        <circle cx="17" cy="16" r="4" />
        <path d="M17 13.8v4.4M14.8 16h4.4" />
      </>
    ),
    technicians: (
      <>
        <circle cx="9" cy="7" r="3" />
        <path d="M3.5 20c.8-4.2 2.6-6.2 5.5-6.2s4.7 2 5.5 6.2" />
        <path d="M16 11.5a3 3 0 1 0 0-5.7M17 14.5c2.2.4 3.7 2.2 4.5 5.5" />
      </>
    ),
    payments: (
      <>
        <rect x="3" y="6" width="18" height="12" rx="2" />
        <path d="M3 10h18M15 14h3" />
      </>
    ),
    reports: (
      <>
        <path d="M4 20V10M10 20V5M16 20v-8M22 20H2" />
      </>
    ),
    'assigned-jobs': (
      <>
        <path d="M9 11l3 3L22 4" />
        <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
      </>
    ),
    navigation: (
      <>
        <path d="M12 21s7-5.2 7-11a7 7 0 1 0-14 0c0 5.8 7 11 7 11Z" />
        <circle cx="12" cy="10" r="2.5" />
      </>
    ),
    'repair-report': (
      <>
        <path d="M6 3h9l3 3v15H6z" />
        <path d="M14 3v4h4M9 12h6M9 16h6" />
      </>
    ),
    status: (
      <>
        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
        <path d="m9 11 3 3L22 4" />
      </>
    ),
    logout: (
      <>
        <path d="M10 17l5-5-5-5M15 12H3" />
        <path d="M13 4h5a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3h-5" />
      </>
    ),
    calendar: (
      <>
        <rect x="4" y="5" width="16" height="16" rx="2" />
        <path d="M8 3v4M16 3v4M4 10h16" />
      </>
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v6l4 2" />
      </>
    ),
    'user-check': (
      <>
        <circle cx="10" cy="8" r="4" />
        <path d="M3.5 21c1-4.5 3.2-6.8 6.5-6.8 1.7 0 3.1.6 4.2 1.7" />
        <path d="M16 19l2 2 4-5" />
      </>
    ),
    wallet: (
      <>
        <path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H20v14H6.5A2.5 2.5 0 0 1 4 16.5Z" />
        <path d="M16 11h5v4h-5a2 2 0 0 1 0-4Z" />
      </>
    ),
    bell: (
      <>
        <path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
        <path d="M10 21h4" />
      </>
    ),
    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="M20 20l-3.5-3.5" />
      </>
    ),
  }

  return (
    <span className={`sidebar-icon sidebar-icon-${module}`} aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        {paths[module] || paths.dashboard}
      </svg>
    </span>
  )
}

function TechnicianUiIcon({ name, className = '' }) {
  const icons = {
    add: (
      <>
        <path d="M12 5v14M5 12h14" />
      </>
    ),
    back: (
      <>
        <path d="M19 12H5" />
        <path d="m12 19-7-7 7-7" />
      </>
    ),
    calendar: (
      <>
        <rect x="3" y="4" width="18" height="18" rx="2" />
        <path d="M16 2v4M8 2v4M3 10h18" />
      </>
    ),
    delete: (
      <>
        <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" />
        <path d="M10 11v6M14 11v6" />
      </>
    ),
    edit: (
      <>
        <path d="M12 20h9" />
        <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
      </>
    ),
    email: (
      <>
        <rect x="4" y="4" width="16" height="16" rx="2" />
        <path d="m22 6-10 7L2 6" />
      </>
    ),
    location: (
      <>
        <path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z" />
        <circle cx="12" cy="10" r="3" />
      </>
    ),
    phone: (
      <>
        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.9.33 1.77.63 2.6a2 2 0 0 1-.45 2.11L8 9.7a16 16 0 0 0 6.3 6.3l1.27-1.27a2 2 0 0 1 2.11-.45c.83.3 1.7.51 2.6.63A2 2 0 0 1 22 16.92Z" />
      </>
    ),
    save: (
      <>
        <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2Z" />
        <path d="M17 21v-8H7v8M7 3v5h8" />
      </>
    ),
    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </>
    ),
    specialty: (
      <>
        <path d="M14.7 6.3a1 1 0 0 0-1.4 0l-7 7a4 4 0 0 0 5.7 5.7l7-7a1 1 0 0 0 0-1.4" />
        <path d="M8 16l8-8" />
      </>
    ),
    time: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    upload: (
      <>
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
        <path d="m17 8-5-5-5 5" />
        <path d="M12 3v12" />
      </>
    ),
    user: (
      <>
        <path d="M16 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2" />
        <circle cx="9.5" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      </>
    ),
    view: (
      <>
        <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
        <circle cx="12" cy="12" r="3" />
      </>
    ),
  }

  return (
    <svg aria-hidden="true" className={className} fill="none" focusable="false" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24">
      {icons[name]}
    </svg>
  )
}

function getTechnicianInitials(technician) {
  return [technician?.firstName, technician?.lastName]
    .filter(Boolean)
    .map((part) => String(part).trim().charAt(0).toUpperCase())
    .join('')
    .slice(0, 2) || 'T'
}

function getTechnicianEmail(technician) {
  return technician?.email
    || technician?.technicianEmail
    || technician?.emailAddress
    || technician?.userEmail
    || technician?.accountEmail
    || technician?.user?.email
    || ''
}

function getStaffSidebarProfile(session, isAdmin) {
  const profile = isAdmin
    ? (session?.admin || session?.user || session)
    : (session?.technician || session?.user || session)
  const fullName = [
    profile?.firstName || profile?.firstname || profile?.givenName,
    profile?.lastName || profile?.lastname || profile?.familyName,
  ]
    .map((part) => String(part || '').trim())
    .filter(Boolean)
    .join(' ')
  const displayName = fullName
    || profile?.fullName
    || profile?.name
    || profile?.displayName
    || (isAdmin ? 'Admin' : 'Technician')
  const initials = String(displayName)
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')

  return {
    displayName,
    initials: initials || (isAdmin ? 'A' : 'T'),
  }
}

function TechnicianAvatar({ technician }) {
  if (technician?.profilePhoto) {
    return (
      <span className="technician-table-photo">
        <img src={technician.profilePhoto} alt={`${getTechnicianName(technician)} profile`} />
      </span>
    )
  }

  return <span className="technician-table-initials">{getTechnicianInitials(technician)}</span>
}

function TechnicianIconField({ icon, label, name, type = 'text', ...props }) {
  return (
    <div className="technician-form-group">
      <label htmlFor={name}>{label}</label>
      <div className="technician-field">
        <TechnicianUiIcon className="technician-field-icon" name={icon} />
        <input id={name} name={name} type={type} {...props} />
      </div>
    </div>
  )
}

function TechnicianSectionTitle({ copy, icon, title }) {
  return (
    <div className="technician-section-title">
      <span className="technician-section-icon">
        <TechnicianUiIcon name={icon} />
      </span>
      <div>
        <h2>{title}</h2>
        <p>{copy}</p>
      </div>
    </div>
  )
}

function getAdminBookingAmount(booking) {
  const rawAmount = booking?.amount
    ?? booking?.totalAmount
    ?? booking?.serviceCost
    ?? booking?.paymentAmount
    ?? booking?.repairFee
    ?? 0
  const parsedAmount = Number(String(rawAmount).replace(/[^0-9.-]/g, ''))

  return Number.isFinite(parsedAmount) ? parsedAmount : 0
}

function formatPesoAmount(amount) {
  return `PHP ${new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(amount || 0)}`
}

function getAdminDateRangeLabel() {
  const endDate = new Date()
  const startDate = new Date()
  startDate.setDate(endDate.getDate() - 6)

  const startLabel = startDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  const endLabel = endDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

  return `${startLabel} - ${endLabel}`
}

function getAdminMonthKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

function getBookingDate(booking) {
  const timestamp = Date.parse(booking?.preferredDate || booking?.updatedAt || booking?.createdAt || '')
  return Number.isFinite(timestamp) ? new Date(timestamp) : null
}

function getAdminMonthlyAnalytics(bookings) {
  const today = new Date()
  const months = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(today.getFullYear(), today.getMonth() - (5 - index), 1)
    return {
      key: getAdminMonthKey(date),
      label: date.toLocaleDateString('en-US', { month: 'short' }),
      bookings: 0,
      completed: 0,
    }
  })
  const monthMap = new Map(months.map((month) => [month.key, month]))

  bookings.forEach((booking) => {
    const bookingDate = getBookingDate(booking)
    if (!bookingDate) return

    const month = monthMap.get(getAdminMonthKey(bookingDate))
    if (!month) return

    month.bookings += 1
    if (String(booking.bookingStatus || '').toUpperCase() === 'COMPLETED') {
      month.completed += 1
    }
  })

  return months
}

function buildAdminChartPoints(values) {
  const maxValue = Math.max(1, ...values)
  const xStart = 60
  const xStep = 118
  const yBottom = 180
  const yRange = 125

  return values.map((value, index) => {
    const x = xStart + (index * xStep)
    const y = yBottom - ((value / maxValue) * yRange)
    return `${x},${y.toFixed(1)}`
  }).join(' ')
}

const adminRepairStatuses = ['All', 'Pending', 'Approved', 'Assigned', 'On The Way', 'In Progress', 'Completed', 'Cancelled']
const adminRepairTypes = ['All', 'Screen Repair', 'Battery Replacement', 'Charging Port', 'Water Damage', 'Software Issue']
const adminPaymentStatuses = ['All', 'Paid', 'Unpaid']

function getAdminRepairStatusLabel(status) {
  const normalizedStatus = String(status || 'PENDING').toUpperCase()

  if (normalizedStatus === 'ON_THE_WAY') return 'On The Way'
  if (normalizedStatus === 'IN_PROGRESS') return 'In Progress'

  return formatServiceName(normalizedStatus)
}

function getAdminPaymentStatusLabel(booking) {
  return getPaymentStatusCode(booking?.paymentStatus) === '2' ? 'Paid' : 'Unpaid'
}

function getPaymentStatusCode(paymentStatus) {
  const normalizedStatus = String(paymentStatus ?? '1').trim().toUpperCase()

  return normalizedStatus === '2' || normalizedStatus === 'PAID' ? '2' : '1'
}

function getAdminPaymentStatusClass(booking) {
  return String(getAdminPaymentStatusLabel(booking)).toLowerCase().replace(/\s+/g, '-')
}

function getAdminRepairStatusClass(status) {
  const normalizedStatus = String(status || 'PENDING').toUpperCase()

  if (normalizedStatus === 'ON_THE_WAY' || normalizedStatus === 'IN_PROGRESS') return 'progress'

  return statusClass(normalizedStatus)
}

function getAdminRepairRequestSearchText(request) {
  return [
    request?.bookingReference,
    request?.customerName,
    request?.customerId,
    request?.customerContactNumber,
    request?.deviceBrand,
    request?.deviceModel,
    formatServiceName(request?.repairCategory),
    formatPreferredSchedule(request),
    request?.fullAddress,
    getAdminRepairStatusLabel(request?.bookingStatus),
    getAdminPaymentStatusLabel(request),
  ].join(' ').toLowerCase()
}

function sanitizeRepairFeeInput(value) {
  const cleanedValue = String(value || '').replace(/[^\d.]/g, '')
  const [wholePart, ...decimalParts] = cleanedValue.split('.')

  if (decimalParts.length === 0) return wholePart

  return `${wholePart}.${decimalParts.join('').slice(0, 2)}`
}

function canAdminEditRepairRequest(request) {
  return ['ASSIGNED', 'ON_THE_WAY', 'IN_PROGRESS'].includes(String(request?.bookingStatus || '').toUpperCase())
}

function bookingToAdminEditForm(request) {
  return {
    repairFee: request?.repairFee == null ? '' : String(request.repairFee),
    paymentMethod: request?.paymentMethod || 'CASH',
    paymentStatus: getPaymentStatusCode(request?.paymentStatus),
    repairCategory: request?.repairCategory || 'SCREEN_REPAIR',
    bookingStatus: String(request?.bookingStatus || 'ASSIGNED').toUpperCase() === 'IN_PROGRESS'
      ? 'ON_THE_WAY'
      : String(request?.bookingStatus || 'ASSIGNED').toUpperCase(),
  }
}

export function RoleDashboard({ initialConfirmationModal = null, initialModule, initialRepairRequests = [], initialTechnicianMode, initialTechnicians, role, session, message, onLogout, onSessionExpired }) {
  const isAdmin = role === 'admin'
  const [activeModule, setActiveModule] = useState(initialModule || 'dashboard')
  const [adminSidebarOpen, setAdminSidebarOpen] = useState(false)
  const [adminSidebarCollapsed, setAdminSidebarCollapsed] = useState(false)
  const [repairRequests, setRepairRequests] = useState(initialRepairRequests)
  const [repairRequestsLoading, setRepairRequestsLoading] = useState(isAdmin && initialRepairRequests.length === 0)
  const [selectedRepairRequest, setSelectedRepairRequest] = useState(initialRepairRequests[0] || null)
  const [adminEditBookingForm, setAdminEditBookingForm] = useState(bookingToAdminEditForm(initialRepairRequests[0]))
  const [assignTechnicianForm, setAssignTechnicianForm] = useState(initialAssignTechnicianForm)
  const [technicians, setTechnicians] = useState(initialTechnicians || [])
  const [technicianForm, setTechnicianForm] = useState(initialTechnicianForm)
  const [selectedTechnician, setSelectedTechnician] = useState(initialTechnicianMode === 'view' ? initialTechnicians?.[0] || null : null)
  const [technicianMode, setTechnicianMode] = useState(initialTechnicianMode || 'list')
  const [technicianSubmitting, setTechnicianSubmitting] = useState(false)
  const [technicianMessage, setTechnicianMessage] = useState(null)
  const [technicianBookings, setTechnicianBookings] = useState(isAdmin ? [] : initialRepairRequests)
  const [technicianBookingsLoading, setTechnicianBookingsLoading] = useState(!isAdmin && initialRepairRequests.length === 0 && Boolean(session?.technician?.technicianId))
  const [selectedTechnicianBooking, setSelectedTechnicianBooking] = useState(isAdmin ? null : initialRepairRequests[0] || null)
  const [actionModal, setActionModal] = useState(null)
  const [confirmationModal, setConfirmationModal] = useState(initialConfirmationModal)
  const modules = isAdmin
    ? ['dashboard', 'repair-requests', 'assign-technician', 'technicians']
    : ['dashboard', 'assigned-jobs', 'navigation', 'status']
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
    setAdminSidebarOpen(false)
  }

  function handleEditRepairRequest(request) {
    setSelectedRepairRequest(request)
    setAdminEditBookingForm(bookingToAdminEditForm(request))
    setActiveModule('repair-request-edit')
    setAdminSidebarOpen(false)
  }

  function handleModuleNavigate(module) {
    setActiveModule(module)
    setAdminSidebarOpen(false)
  }

  function handleAdminMenuToggle() {
    const isMobileAdminMenu = typeof globalThis.matchMedia === 'function'
      && globalThis.matchMedia('(max-width: 900px)').matches

    if (isMobileAdminMenu) {
      setAdminSidebarOpen((open) => !open)
      return
    }

    setAdminSidebarCollapsed((collapsed) => !collapsed)
  }

  async function handleAssignTechnician(payload) {
    setTechnicianMessage(null)
    if (!payload.bookingId) {
      setActionModal({ type: 'error', title: 'Assignment Error', text: 'Select a booking before assigning a technician.' })
      return
    }

    const repairFee = Number(payload.repairFee)
    if (payload.repairFee === '' || Number.isNaN(repairFee) || repairFee < 0) {
      setActionModal({ type: 'error', title: 'Assignment Error', text: 'Enter a valid repair fee.' })
      return
    }

    try {
      const response = await assignTechnicianToBooking(payload.bookingId, {
        technicianId: payload.technicianId,
        assignedSchedule: payload.assignedSchedule,
        repairFee,
        adminNotes: payload.adminNotes,
        version: payload.version,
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
      const response = await updateBookingStatus(request.bookingId, bookingStatus, session.token, request.version)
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

  async function handleAdminBookingUpdate(event) {
    event.preventDefault()

    if (!selectedRepairRequest?.bookingId) {
      setActionModal({ type: 'error', title: 'Update Error', text: 'Select a repair request before updating.' })
      return
    }

    const repairFee = Number(adminEditBookingForm.repairFee)
    if (adminEditBookingForm.repairFee === '' || Number.isNaN(repairFee) || repairFee < 0) {
      setActionModal({ type: 'error', title: 'Update Error', text: 'Enter a valid repair fee.' })
      return
    }

    if (!adminEditBookingForm.repairCategory) {
      setActionModal({ type: 'error', title: 'Update Error', text: 'Repair issue is required.' })
      return
    }

    if (!['1', '2'].includes(String(adminEditBookingForm.paymentStatus))) {
      setActionModal({ type: 'error', title: 'Update Error', text: 'Payment status is required.' })
      return
    }

    try {
      const response = await updateAdminBooking(selectedRepairRequest.bookingId, {
        repairFee,
        paymentMethod: adminEditBookingForm.paymentMethod,
        paymentStatus: adminEditBookingForm.paymentStatus,
        repairCategory: adminEditBookingForm.repairCategory,
        bookingStatus: adminEditBookingForm.bookingStatus,
        version: selectedRepairRequest.version,
      }, session.token)

      setRepairRequests((current) => current.map((request) => (
        request.bookingId === selectedRepairRequest.bookingId ? response.data : request
      )))
      setSelectedRepairRequest(response.data)
      setAdminEditBookingForm(bookingToAdminEditForm(response.data))
      setActionModal({ type: 'success', title: 'Booking Updated', text: response.message })
    } catch (error) {
      if (handleRoleAuthenticatedError(error)) return
      setActionModal({ type: 'error', title: 'Update Error', text: error.message })
    }
  }

  async function handlePaymentStatusChange(booking, paymentStatus) {
    if (!booking?.bookingId) {
      setActionModal({ type: 'error', title: 'Payment Error', text: 'Select a booking before updating payment status.' })
      return
    }

    try {
      const response = await updateBookingPaymentStatus(booking.bookingId, paymentStatus, session.token, booking.version)
      setRepairRequests((current) => current.map((item) => (
        item.bookingId === booking.bookingId ? response.data : item
      )))
      setTechnicianBookings((current) => current.map((item) => (
        item.bookingId === booking.bookingId ? response.data : item
      )))
      setSelectedRepairRequest((current) => (current?.bookingId === booking.bookingId ? response.data : current))
      setSelectedTechnicianBooking((current) => (current?.bookingId === booking.bookingId ? response.data : current))
      setAdminEditBookingForm((current) => (
        selectedRepairRequest?.bookingId === booking.bookingId ? bookingToAdminEditForm(response.data) : current
      ))
      setActionModal({ type: 'success', title: 'Payment Updated', text: response.message })
    } catch (error) {
      if (handleRoleAuthenticatedError(error)) return
      setActionModal({ type: 'error', title: 'Payment Error', text: error.message })
    }
  }

  async function handleAddTechnician(technician) {
    setTechnicianMessage(null)
    setTechnicianSubmitting(true)
    try {
      const response = await createTechnician(technician, session.token)
      const savedTechnician = { ...technician, ...response.data, email: getTechnicianEmail(response.data) || technician.email }
      setTechnicians((current) => [savedTechnician, ...current])
      setTechnicianForm(initialTechnicianForm)
      setTechnicianMode('list')
      setActionModal({ type: 'success', title: 'Technician Added', text: response.message })
    } catch (error) {
      if (handleRoleAuthenticatedError(error)) return
      setActionModal({ type: 'error', title: 'Add Error', text: error.message })
    } finally {
      setTechnicianSubmitting(false)
    }
  }

  async function handleUpdateTechnician(technician) {
    if (!selectedTechnician?.technicianId) {
      setActionModal({ type: 'error', title: 'Update Error', text: 'Select a technician before updating.' })
      return
    }

    setTechnicianMessage(null)
    setTechnicianSubmitting(true)
    try {
      const response = await updateTechnician(selectedTechnician.technicianId, technician, session.token)
      const savedTechnician = {
        ...selectedTechnician,
        ...technician,
        ...response.data,
        email: getTechnicianEmail(response.data) || getTechnicianEmail(technician) || getTechnicianEmail(selectedTechnician),
      }
      setTechnicians((current) => current.map((item) => (
        item.technicianId === selectedTechnician.technicianId ? savedTechnician : item
      )))
      setSelectedTechnician(savedTechnician)
      setTechnicianForm(initialTechnicianForm)
      setTechnicianMode('view')
      setActionModal({ type: 'success', title: 'Technician Updated', text: response.message })
    } catch (error) {
      if (handleRoleAuthenticatedError(error)) return
      setActionModal({ type: 'error', title: 'Update Error', text: error.message })
    } finally {
      setTechnicianSubmitting(false)
    }
  }

  function handleDeleteTechnician(technician) {
    if (!technician?.technicianId) {
      setActionModal({ type: 'error', title: 'Delete Error', text: 'Select a technician before deleting.' })
      return
    }

    setConfirmationModal({
      source: 'delete-technician',
      technician,
      title: `Delete ${getTechnicianName(technician)}?`,
      text: 'This technician record will be permanently removed.',
    })
  }

  async function confirmDeleteTechnician(modal) {
    const technician = modal?.technician

    if (!technician?.technicianId) {
      setConfirmationModal(null)
      setActionModal({ type: 'error', title: 'Delete Error', text: 'Select a technician before deleting.' })
      return
    }

    setConfirmationModal(null)
    setTechnicianMessage(null)

    try {
      const response = await deleteTechnician(technician.technicianId, session.token, technician.version)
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
      const response = await updateBookingStatus(request.bookingId, bookingStatus, session.token, request.version)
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
    if (confirmationModal?.source === 'delete-technician') {
      confirmDeleteTechnician(confirmationModal)
      return
    }

    if (!confirmationModal?.request?.bookingId) return

    if (confirmationModal.source === 'technician') {
      confirmTechnicianStatusChange(confirmationModal)
      return
    }

    confirmRepairRequestStatusChange()
  }

  const sidebarOpenClass = adminSidebarOpen ? (isAdmin ? 'admin-sidebar-open' : 'technician-sidebar-open') : ''
  const sidebarCollapsedClass = adminSidebarCollapsed ? (isAdmin ? 'admin-sidebar-collapsed' : 'technician-sidebar-collapsed') : ''
  const sidebarLabel = isAdmin ? 'admin' : 'technician'
  const sidebarProfile = getStaffSidebarProfile(session, isAdmin)

  return (
    <div className={`app ${isAdmin ? 'admin-app' : 'technician-app'} ${sidebarOpenClass} ${sidebarCollapsedClass}`}>
      <aside className="sidebar">
        <div className="brand">
          <div className="logo">{sidebarProfile.initials}</div>
          <div className="brand-copy">
            <span>{sidebarProfile.displayName}</span>
          </div>
          <button
            className="admin-menu-toggle"
            type="button"
            aria-label={`Toggle ${sidebarLabel} menu`}
            aria-expanded={adminSidebarOpen || !adminSidebarCollapsed}
            onClick={handleAdminMenuToggle}
          >
            <span />
            <span />
            <span />
          </button>
        </div>
        <nav className="menu">
          {modules.map((module) => (
            <button
              className={activeModule === module ? 'active' : ''}
              key={module}
              type="button"
              onClick={() => handleModuleNavigate(module)}
            >
              <SidebarIcon module={module} />
              <span className="sidebar-label">{labels[module]}</span>
            </button>
          ))}
        </nav>
        <button className="sidebar-logout" type="button" onClick={onLogout}>
          <SidebarIcon module="logout" />
          <span className="sidebar-label">Logout</span>
        </button>
      </aside>
      <button
        className="admin-sidebar-backdrop"
        type="button"
        aria-label={`Close ${sidebarLabel} menu`}
        onClick={() => setAdminSidebarOpen(false)}
      />

      <main className="main">
        {message && <StatusMessage message={message} />}
        {technicianMessage && <StatusMessage message={technicianMessage} />}
        {isAdmin ? (
          <AdminModule
            module={activeModule}
            adminEditBookingForm={adminEditBookingForm}
            assignTechnicianForm={assignTechnicianForm}
            repairRequests={repairRequests}
            repairRequestsLoading={repairRequestsLoading}
            selectedRepairRequest={selectedRepairRequest}
            selectedTechnician={selectedTechnician}
            setSelectedTechnician={setSelectedTechnician}
            setTechnicianForm={setTechnicianForm}
            setTechnicianMode={setTechnicianMode}
            technicianForm={technicianForm}
            technicianMode={technicianMode}
            technicianSubmitting={technicianSubmitting}
            technicians={technicians}
            onAddTechnician={handleAddTechnician}
            onAssignTechnician={handleAssignTechnician}
            onDeleteTechnician={handleDeleteTechnician}
            onEditRepairRequest={handleEditRepairRequest}
            onAdminEditBookingChange={setAdminEditBookingForm}
            onAdminEditBookingSubmit={handleAdminBookingUpdate}
            onRepairRequestStatusChange={handleRepairRequestStatusChange}
            onPaymentStatusChange={handlePaymentStatusChange}
            onShowActionModal={setActionModal}
            onViewRepairRequest={handleViewRepairRequest}
            onBackToRepairRequests={() => handleModuleNavigate('repair-requests')}
            onNavigate={handleModuleNavigate}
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
            onPaymentStatusChange={handlePaymentStatusChange}
            onStatusChange={handleTechnicianStatusChange}
            onNavigate={handleModuleNavigate}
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
export function AdminModule({
  module,
  adminEditBookingForm,
  assignTechnicianForm,
  repairRequests,
  repairRequestsLoading,
  selectedRepairRequest,
  selectedTechnician,
  setSelectedTechnician,
  setTechnicianForm,
  setTechnicianMode,
  technicianForm,
  technicianMode,
  technicianSubmitting,
  technicians,
  onAddTechnician,
  onAssignTechnician,
  onDeleteTechnician,
  onEditRepairRequest,
  onAdminEditBookingChange,
  onAdminEditBookingSubmit,
  onRepairRequestStatusChange,
  onShowActionModal,
  onBackToRepairRequests,
  onNavigate,
  onViewRepairRequest,
  setAssignTechnicianForm,
  onUpdateTechnician,
}) {
  const requestsPerPage = 5
  const [repairRequestPage, setRepairRequestPage] = useState(1)
  const [repairRequestFilters, setRepairRequestFilters] = useState({
    payment: 'All',
    query: '',
    status: 'All',
    type: 'All',
  })

  function updateRepairRequestFilter(name, value) {
    setRepairRequestFilters((current) => ({
      ...current,
      [name]: value,
    }))
    setRepairRequestPage(1)
  }

  function clearRepairRequestFilters() {
    setRepairRequestFilters({
      payment: 'All',
      query: '',
      status: 'All',
      type: 'All',
    })
    setRepairRequestPage(1)
  }

  if (module === 'repair-request-details') {
    return (
      <AdminRepairRequestDetailsPage
        request={selectedRepairRequest}
        onBack={onBackToRepairRequests}
      />
    )
  }

  if (module === 'repair-request-edit') {
    return (
      <AdminRepairRequestEditPage
        form={adminEditBookingForm}
        request={selectedRepairRequest}
        onBack={onBackToRepairRequests}
        onChange={onAdminEditBookingChange}
        onSubmit={onAdminEditBookingSubmit}
      />
    )
  }

  if (module === 'repair-requests') {
    const filteredRequests = repairRequests
      .filter((request) => {
        const requestStatus = getAdminRepairStatusLabel(request.bookingStatus)
        const requestType = formatServiceName(request.repairCategory)
        const paymentStatus = getAdminPaymentStatusLabel(request)
        const query = repairRequestFilters.query.trim().toLowerCase()

        return (
          (!query || getAdminRepairRequestSearchText(request).includes(query))
          && (repairRequestFilters.status === 'All' || requestStatus === repairRequestFilters.status)
          && (repairRequestFilters.type === 'All' || requestType === repairRequestFilters.type)
          && (repairRequestFilters.payment === 'All' || paymentStatus === repairRequestFilters.payment)
        )
      })
      .sort(compareBookingsByUpdatedDate)
    const totalRepairRequestPages = Math.max(1, Math.ceil(filteredRequests.length / requestsPerPage))
    const currentRepairRequestPage = Math.min(repairRequestPage, totalRepairRequestPages)
    const pageStart = (currentRepairRequestPage - 1) * requestsPerPage
    const visibleRepairRequests = filteredRequests.slice(pageStart, pageStart + requestsPerPage)

    return (
      <div className="admin-repair-page">
        <PageHeader title="Repair Request" copy="Review pending repair requests from all customers." />

        <section className="admin-request-panel">
          <div className="admin-request-panel-head">
            <div>
              <h2>Request Management</h2>
              <p>Use the search and filters to view pending, approved, assigned, completed, or cancelled requests.</p>
            </div>
            <span className="admin-visible-count">{filteredRequests.length} shown</span>
          </div>

          <div className="admin-request-filters">
            <label className="admin-filter-field" htmlFor="repairRequestSearch">
              <SidebarIcon module="search" />
              <input
                id="repairRequestSearch"
                type="search"
                value={repairRequestFilters.query}
                onChange={(event) => updateRepairRequestFilter('query', event.target.value)}
                placeholder="Search"
              />
            </label>
            <label className="admin-filter-field" htmlFor="repairStatusFilter">
              <select
                id="repairStatusFilter"
                value={repairRequestFilters.status}
                onChange={(event) => updateRepairRequestFilter('status', event.target.value)}
              >
                {adminRepairStatuses.map((status) => (
                  <option key={status} value={status}>{status === 'All' ? 'Status' : status}</option>
                ))}
              </select>
            </label>
            <label className="admin-filter-field" htmlFor="repairTypeFilter">
              <select
                id="repairTypeFilter"
                value={repairRequestFilters.type}
                onChange={(event) => updateRepairRequestFilter('type', event.target.value)}
              >
                {adminRepairTypes.map((type) => (
                  <option key={type} value={type}>{type === 'All' ? 'Repair Type' : type}</option>
                ))}
              </select>
            </label>
            <label className="admin-filter-field" htmlFor="repairPaymentFilter">
              <select
                id="repairPaymentFilter"
                value={repairRequestFilters.payment}
                onChange={(event) => updateRepairRequestFilter('payment', event.target.value)}
              >
                {adminPaymentStatuses.map((payment) => (
                  <option key={payment} value={payment}>{payment === 'All' ? 'Payment' : payment}</option>
                ))}
              </select>
            </label>
            <button className="admin-clear-filter" type="button" onClick={clearRepairRequestFilters}>Clear</button>
          </div>

          <div className="admin-request-tabs" aria-label="Repair request status filters">
            {adminRepairStatuses.map((status) => (
              <button
                className={repairRequestFilters.status === status ? 'active' : ''}
                key={status}
                type="button"
                onClick={() => updateRepairRequestFilter('status', status)}
              >
                {status}
              </button>
            ))}
          </div>

          <div className="admin-request-table-wrap">
          <table>
              <thead><tr><th>Reference</th><th>Customer</th><th>Contact</th><th>Device</th><th>Issue</th><th>Preferred Date</th><th>Address</th><th>Status</th><th>Payment</th><th>Action</th></tr></thead>
            <tbody>
              {repairRequestsLoading ? (
                <tr><td colSpan="10">Loading pending requests...</td></tr>
              ) : visibleRepairRequests.length > 0 ? visibleRepairRequests.map((request) => {
                const requestStatus = getAdminRepairStatusLabel(request.bookingStatus)
                const canReview = requestStatus === 'Pending'

                return (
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
                    <td>
                      <span className="admin-request-customer">{request.customerName || request.customerId || 'Customer'}</span>
                    </td>
                  <td>{request.customerContactNumber || 'Not available'}</td>
                  <td>{[request.deviceBrand, request.deviceModel].filter(Boolean).join(' ') || 'Not set'}</td>
                  <td>{formatServiceName(request.repairCategory)}</td>
                  <td>{formatPreferredSchedule(request)}</td>
                  <td className="wrap-cell">{request.fullAddress || 'Not set'}</td>
                    <td><span className={`admin-request-status ${getAdminRepairStatusClass(request.bookingStatus)}`}>{requestStatus}</span></td>
                    <td><span className={`admin-request-status ${getAdminPaymentStatusClass(request)}`}>{getAdminPaymentStatusLabel(request)}</span></td>
                  <td>
                    <div className="table-actions">
                        {canReview ? (
                          <>
                            <button
                              className="admin-request-action primary"
                              type="button"
                              aria-label={`Approve request ${request.bookingReference}`}
                              title="Approve request"
                              onClick={() => onRepairRequestStatusChange(request, 'APPROVED')}
                            >
                              Approve
                            </button>
                            <button
                              className="admin-request-action"
                              type="button"
                              aria-label={`Cancel request ${request.bookingReference}`}
                              title="Cancel request"
                              onClick={() => onRepairRequestStatusChange(request, 'CANCELLED')}
                            >
                              Reject
                            </button>
                          </>
                        ) : requestStatus === 'Approved' ? (
                          <button className="admin-request-action primary" type="button" onClick={() => onNavigate('assign-technician')}>Assign</button>
                        ) : (
                          canAdminEditRepairRequest(request) ? (
                            <button
                              className="icon-action"
                              type="button"
                              aria-label={`Edit request ${request.bookingReference}`}
                              title="Edit request"
                              onClick={() => onEditRepairRequest(request)}
                            >
                              <EditIcon />
                            </button>
                          ) : null
                        )}
                    </div>
                  </td>
                </tr>
                )
              }) : (
                <tr><td className="admin-request-empty" colSpan="10">No repair requests matched your search/filter.</td></tr>
              )}
            </tbody>
          </table>
          </div>

          <div className="admin-request-footer">
            <span>Showing {visibleRepairRequests.length} of {repairRequests.length} repair requests</span>
            <div className="admin-request-pages">
              <button
                type="button"
                disabled={currentRepairRequestPage === 1}
                onClick={() => setRepairRequestPage((current) => Math.max(1, current - 1))}
              >
                ‹
              </button>
              {Array.from({ length: totalRepairRequestPages }, (_, index) => index + 1).slice(0, 5).map((page) => (
                <button
                  className={currentRepairRequestPage === page ? 'active' : ''}
                  key={page}
                  type="button"
                  onClick={() => setRepairRequestPage(page)}
                >
                  {page}
                </button>
              ))}
              <button
                type="button"
                disabled={currentRepairRequestPage === totalRepairRequestPages}
                onClick={() => setRepairRequestPage((current) => Math.min(totalRepairRequestPages, current + 1))}
              >
                ›
              </button>
            </div>
          </div>
        </section>
      </div>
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
      const nextValue = name === 'repairFee' ? sanitizeRepairFeeInput(value) : value
      setAssignTechnicianForm((current) => ({
        ...current,
        [name]: nextValue,
        ...(name === 'bookingId' ? { assignedSchedule: '', technicianId: '' } : {}),
      }))
    }

    function submitAssignment(event) {
      event.preventDefault()
      const bookingId = assignTechnicianForm.bookingId || selectedRequest?.bookingId || ''

      if (!bookingId) {
        onAssignTechnician({ ...assignTechnicianForm, bookingId, version: selectedRequest?.version })
        return
      }

      const fee = Number(assignTechnicianForm.repairFee)
      if (!assignTechnicianForm.repairFee || Number.isNaN(fee) || fee < 0) {
        onAssignTechnician({ ...assignTechnicianForm, bookingId, version: selectedRequest?.version })
        return
      }

      onAssignTechnician({
        ...assignTechnicianForm,
        assignedSchedule,
        bookingId,
        version: selectedRequest?.version,
      })
    }

    return (
      <>
        <PageHeader title="Assign Technician" copy="Assign an available technician to a pending repair request." />
        <section className="grid-2 admin-assign-layout">
          <form className="card admin-assign-card" onSubmit={submitAssignment}>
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
            <Field
              label="Repair Fee"
              name="repairFee"
              inputMode="decimal"
              pattern="^[0-9]+(\\.[0-9]{1,2})?$"
              value={assignTechnicianForm.repairFee}
              onChange={updateAssignForm}
              placeholder="Enter Repair Fee"
              required
            />
            <div className="form-group">
              <label htmlFor="adminNotes">Admin Notes</label>
              <textarea
                id="adminNotes"
                name="adminNotes"
                maxLength="500"
                onChange={updateAssignForm}
                placeholder="Enter Admin Notes"
                value={assignTechnicianForm.adminNotes}
              />
            </div>
            <div className="actions admin-assign-actions">
              <button className="btn" disabled={!selectedRequest || availableTechnicians.length === 0} type="submit">Assign Technician</button>
            </div>
          </form>
          <div className="card admin-assign-card admin-request-preview-card">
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
        technicianSubmitting={technicianSubmitting}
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

  const sortedBookings = [...repairRequests].sort(compareBookingsByUpdatedDate)
  const pendingCount = repairRequests.filter((request) => String(request.bookingStatus || '').toUpperCase() === 'PENDING').length
  const approvedCount = repairRequests.filter((request) => String(request.bookingStatus || '').toUpperCase() === 'APPROVED').length
  const assignedCount = repairRequests.filter((request) => ['ASSIGNED', 'ON_THE_WAY'].includes(String(request.bookingStatus || '').toUpperCase())).length
  const completedCount = repairRequests.filter((request) => String(request.bookingStatus || '').toUpperCase() === 'COMPLETED').length
  const availableTechnicians = technicians.filter((technician) => String(technician.availabilityStatus || 'AVAILABLE').toUpperCase() === 'AVAILABLE')
  const paymentTotal = repairRequests.reduce((total, booking) => total + getAdminBookingAmount(booking), 0)
  const completionRate = repairRequests.length ? ((completedCount / repairRequests.length) * 100).toFixed(1) : '0.0'
  const activeCount = approvedCount + assignedCount
  const analyticsMonths = getAdminMonthlyAnalytics(repairRequests)
  const bookingPoints = buildAdminChartPoints(analyticsMonths.map((month) => month.bookings))
  const completedPoints = buildAdminChartPoints(analyticsMonths.map((month) => month.completed))
  const recentBookings = sortedBookings.slice(0, 5)

  return (
    <div className="admin-dashboard-page">
      <section className="admin-dashboard-header">
        <div>
          <h1>Dashboard</h1>
        </div>
        <div className="admin-header-actions">
          <button className="admin-date-filter" type="button">
            <SidebarIcon module="calendar" />
            {getAdminDateRangeLabel()}
            <span aria-hidden="true">⌄</span>
          </button>
          <button className="admin-bell" type="button" aria-label="Notifications">
            <SidebarIcon module="bell" />
            {pendingCount > 0 && <strong>{pendingCount}</strong>}
          </button>
        </div>
      </section>
      <section className="admin-stats-grid mb">
        <div className="card stat admin-stat"><div><span>Total Bookings</span><strong>{repairRequests.length}</strong><small className="positive">{activeCount} <em>active jobs</em></small></div><SidebarIcon module="calendar" /></div>
        <div className="card stat admin-stat"><div><span>Pending Requests</span><strong>{pendingCount}</strong><small className={pendingCount > 0 ? 'warning' : 'positive'}>{approvedCount} <em>ready to assign</em></small></div><SidebarIcon module="clock" /></div>
        <div className="card stat admin-stat"><div><span>Available Technicians</span><strong>{availableTechnicians.length}</strong><small className="positive">{technicians.length} <em>total technicians</em></small></div><SidebarIcon module="user-check" /></div>
        <div className="card stat admin-stat"><div><span>Payments</span><strong>{formatPesoAmount(paymentTotal)}</strong><small className="positive">{completedCount} <em>completed jobs</em></small></div><SidebarIcon module="wallet" /></div>
      </section>
      <section className="admin-dashboard-grid">
        <div className="card admin-dashboard-card admin-analytics-card">
          <div className="admin-card-title"><h2>Booking Analytics</h2><button type="button">Monthly <span aria-hidden="true">⌄</span></button></div>
          <div className="admin-chart-legend"><span><i />Bookings</span><span><i />Completed</span></div>
          <div className="admin-chart">
            <svg viewBox="0 0 680 220" role="img" aria-label="Monthly booking analytics chart">
              <path className="chart-grid" d="M30 20H660M30 70H660M30 120H660M30 170H660M30 215H660" />
              <polyline className="chart-line bookings" points={bookingPoints} />
              <polyline className="chart-line completed" points={completedPoints} />
              <g className="chart-points">
                {bookingPoints.split(' ').map((point) => {
                  const [cx, cy] = point.split(',')
                  return <circle cx={cx} cy={cy} key={point} r="5" />
                })}
              </g>
            </svg>
            <div className="admin-chart-labels">
              {analyticsMonths.map((month) => <span key={month.key}>{month.label}</span>)}
            </div>
          </div>
          <div className="admin-analytics-summary">
            <div><span>Total Bookings</span><strong>{repairRequests.length}</strong></div>
            <div><span>Completed</span><strong>{completedCount}</strong></div>
            <div><span>Completion Rate</span><strong>{completionRate}%</strong></div>
            <div><span>Active Jobs</span><strong>{activeCount}</strong></div>
          </div>
        </div>
        <div className="card admin-dashboard-card admin-overview-card">
          <h2>System Overview</h2>
          <div className="admin-overview-list">
            <button type="button" onClick={() => onNavigate('repair-requests')}><SidebarIcon module="repair-requests" /><span><strong>Review Requests</strong><small>{pendingCount} pending request{pendingCount === 1 ? '' : 's'} need review.</small></span><b>›</b></button>
            <button type="button" onClick={() => onNavigate('assign-technician')}><SidebarIcon module="assign-technician" /><span><strong>Assign Technician</strong><small>{approvedCount} approved job{approvedCount === 1 ? '' : 's'} ready for assignment.</small></span><b>›</b></button>
            <button type="button" onClick={() => onNavigate('reports')}><SidebarIcon module="reports" /><span><strong>Monitor Completion</strong><small>{completedCount} completed repair{completedCount === 1 ? '' : 's'} recorded.</small></span><b>›</b></button>
          </div>
          <button className="admin-view-all" type="button" onClick={() => onNavigate('repair-requests')}>View All Requests</button>
        </div>
      </section>
      <section className="card admin-recent-card">
        <div className="admin-card-title">
          <h2>Recent Bookings</h2>
          <button type="button" onClick={() => onNavigate('repair-requests')}>View Repair Requests</button>
        </div>
        <table>
          <thead><tr><th>Booking ID</th><th>Customer</th><th>Technician</th><th>Status</th></tr></thead>
          <tbody>
            {repairRequestsLoading ? (
              <tr><td colSpan="4">Loading recent bookings...</td></tr>
            ) : recentBookings.length > 0 ? recentBookings.map((booking) => (
              <tr key={booking.bookingId || booking.bookingReference}>
                <td>{booking.bookingReference || booking.bookingId || 'No reference'}</td>
                <td>{getBookingCustomerName(booking)}</td>
                <td>{booking.technicianName || 'Pending'}</td>
                <td><span className={`admin-request-status ${getAdminRepairStatusClass(booking.bookingStatus)}`}>{getAdminRepairStatusLabel(booking.bookingStatus)}</span></td>
              </tr>
            )) : (
              <tr><td colSpan="4">No bookings available yet.</td></tr>
            )}
          </tbody>
        </table>
      </section>
    </div>
  )
}
export function AdminTechniciansPage({
  selectedTechnician,
  setSelectedTechnician,
  setTechnicianForm,
  setTechnicianMode,
  technicianForm,
  technicianMode,
  technicianSubmitting = false,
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
	      getTechnicianEmail(technician),
	      technician.contactNumber,
	      technician.area,
	      technician.specialization,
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

  function removeProfilePhoto() {
    setTechnicianForm((current) => ({ ...current, profilePhoto: '' }))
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

  const selectedTechnicianDays = selectedTechnician ? getSelectedTechnicianDays(selectedTechnician.availableDays) : []
  const selectedTechnicianHours = selectedTechnician ? getTechnicianAvailabilityHours(selectedTechnician) : {}
  const selectedTechnicianScheduleRows = technicianAvailabilityDays.map((day) => {
    const daySchedule = selectedTechnicianHours[day] || {}
    const isAvailable = selectedTechnicianDays.includes(day) && daySchedule.startTime && daySchedule.endTime

    return {
      day,
      from: isAvailable ? daySchedule.startTime : 'Day Off',
      to: isAvailable ? daySchedule.endTime : '--',
      isAvailable,
    }
  })
  const technicianPageTitle = isFormMode
    ? (technicianMode === 'edit' ? 'Edit Technician' : 'Add Technician')
    : (technicianMode === 'view' ? 'Technician Details' : 'Technicians')
  const technicianPageCopy = isFormMode
    ? 'Complete technician profile and availability details.'
    : (technicianMode === 'view' ? 'Review the full technician profile and availability.' : 'Manage technician records and availability.')

  return (
    <div className="technician-redesign">
      <section className="page-header technician-page-header">
        <div>
          <div className="technician-eyebrow">Technician Management</div>
          <h1>{technicianPageTitle}</h1>
          <p>{technicianPageCopy}</p>
        </div>
        {isFormMode || technicianMode === 'view' ? (
          <button className="btn btn-light technician-header-btn" type="button" onClick={() => setTechnicianMode('list')}>
            <TechnicianUiIcon name="back" />
            Back
          </button>
        ) : technicianMode === 'list' ? (
          <button
            className="btn technician-header-btn"
            type="button"
            onClick={() => {
              setTechnicianForm(initialTechnicianForm)
              setSelectedTechnician(null)
              setTechnicianMode('add')
            }}
          >
            <TechnicianUiIcon name="add" />
            Add Technician
          </button>
        ) : null}
      </section>

      {isFormMode && (
        <form className="technician-form-card mb" aria-busy={technicianSubmitting} onSubmit={submitForm}>
          {technicianSubmitting && (
            <div className="technician-loading-overlay" role="status" aria-live="polite">
              <span className="technician-loading-spinner" />
              <strong>{technicianMode === 'edit' ? 'Updating technician...' : 'Adding technician...'}</strong>
            </div>
          )}
          <TechnicianSectionTitle
            copy="Enter the basic details of the technician."
            icon="user"
            title="Technician Information"
          />

          <div className="technician-form-grid">
            {technicianMode === 'add' && (
              <TechnicianIconField disabled={technicianSubmitting} icon="email" label="Email" name="email" type="email" value={technicianForm.email} onChange={updateForm} placeholder="Enter email address" required />
            )}
            <TechnicianIconField disabled={technicianSubmitting} icon="user" label="First Name" name="firstName" value={technicianForm.firstName} onChange={updateForm} maxLength="50" placeholder="Enter first name" required />
            <TechnicianIconField disabled={technicianSubmitting} icon="user" label="Last Name" name="lastName" value={technicianForm.lastName} onChange={updateForm} maxLength="50" placeholder="Enter last name" required />
            <TechnicianIconField
              disabled={technicianSubmitting}
              icon="phone"
              inputMode="numeric"
              label="Contact Number"
              maxLength="11"
              minLength="11"
              name="contactNumber"
              pattern="[0-9]{11}"
              placeholder="Enter contact number"
              value={technicianForm.contactNumber}
              onChange={updateForm}
              required
            />
            <TechnicianIconField disabled={technicianSubmitting} icon="location" label="Area" name="area" value={technicianForm.area} onChange={updateForm} placeholder="Enter service area" required />
            <TechnicianIconField disabled={technicianSubmitting} icon="specialty" label="Specialization" name="specialization" value={technicianForm.specialization} onChange={updateForm} placeholder="Enter specialization" required />
            <div className="technician-form-group">
              <label htmlFor="profilePhoto">Technician Picture</label>
              <div className={`technician-photo-control ${technicianForm.profilePhoto ? 'has-photo' : ''}`}>
                <label className={`technician-upload-box ${technicianForm.profilePhoto ? 'has-photo' : ''}`} htmlFor="profilePhoto">
	                  <input id="profilePhoto" name="profilePhoto" type="file" accept="image/*" disabled={technicianSubmitting} onChange={updateProfilePhoto} />
                  {technicianForm.profilePhoto ? (
                  <>
                    <img className="technician-photo-preview" src={technicianForm.profilePhoto} alt="Technician preview" />
                    <span className="technician-photo-actions">
                      <span className="technician-upload-overlay">Change Photo</span>
	                      <button className="technician-remove-photo" type="button" disabled={technicianSubmitting} onClick={removeProfilePhoto}>
                        Remove Photo
                      </button>
                    </span>
                  </>
                  ) : (
                    <>
                      <span className="technician-upload-icon">
                        <TechnicianUiIcon name="upload" />
                      </span>
                      <span>Upload Photo<small>JPG or PNG image</small></span>
                    </>
                  )}
                </label>
              </div>
            </div>
          </div>

          <input name="availabilityStatus" type="hidden" value={technicianForm.availabilityStatus || 'AVAILABLE'} readOnly />
          <hr className="technician-divider" />

          <TechnicianSectionTitle
            copy="Set the days and hours the technician is available."
            icon="time"
            title="Working Hours & Availability"
          />

          <section className="technician-schedule-card" aria-labelledby="weekly-availability-title">
            <div className="technician-schedule-row header" id="weekly-availability-title">
              <span>Day</span>
              <span>On Duty</span>
              <span>From</span>
              <span>To</span>
            </div>
            {technicianAvailabilityDays.map((day) => {
              const checked = getSelectedTechnicianDays(technicianForm.availableDays).includes(day)
              const daySchedule = getTechnicianAvailabilityHours(technicianForm)[day] || {}
              const dayId = day.toLowerCase()

              return (
                <div className="technician-schedule-row" key={day}>
                  <span className="technician-day-name">
                    <span className="technician-mini-icon"><TechnicianUiIcon name="calendar" /></span>
                    {day}
                  </span>
                  <label className="technician-toggle" htmlFor={`${dayId}-is-open`}>
	                    <input id={`${dayId}-is-open`} type="checkbox" checked={checked} disabled={technicianSubmitting} onChange={() => toggleAvailabilityDay(day)} />
                    <span className="technician-toggle-slider" />
                  </label>
                  <select
                    aria-label={`${day} duty time from`}
	                    disabled={!checked || technicianSubmitting}
                    name={`${dayId}StartTime`}
                    onChange={(event) => updateAvailabilityTime(day, 'startTime', event.target.value)}
                    required={checked}
                    value={checked ? daySchedule.startTime || '' : ''}
                  >
                    <option value="">From</option>
                    {halfHourTimeOptions.map((time) => (
                      <option key={time} value={time}>{time}</option>
                    ))}
                  </select>
                  <select
                    aria-label={`${day} duty time to`}
	                    disabled={!checked || technicianSubmitting}
                    name={`${dayId}EndTime`}
                    onChange={(event) => updateAvailabilityTime(day, 'endTime', event.target.value)}
                    required={checked}
                    value={checked ? daySchedule.endTime || '' : ''}
                  >
                    <option value="">To</option>
                    {halfHourTimeOptions.map((time) => (
                      <option key={time} value={time}>{time}</option>
                    ))}
                  </select>
                </div>
              )
            })}
            <input name="availableDays" type="hidden" value={technicianForm.availableDays} required readOnly />
          </section>

          <div className="technician-form-actions">
	            <button className="btn" type="submit" disabled={technicianSubmitting}>
	              <TechnicianUiIcon name="save" />
	              {technicianSubmitting ? 'Saving...' : 'Save'}
	            </button>
	            <button className="btn btn-light" type="button" disabled={technicianSubmitting} onClick={() => setTechnicianMode('list')}>Cancel</button>
          </div>
        </form>
      )}

      {technicianMode === 'view' && selectedTechnician ? (
        <div className="technician-detail-layout">
          <section className="technician-detail-profile-card">
            <div className="technician-detail-avatar">
              {selectedTechnician.profilePhoto ? (
                <img src={selectedTechnician.profilePhoto} alt={`${getTechnicianName(selectedTechnician)} profile`} />
              ) : (
                getTechnicianInitials(selectedTechnician)
              )}
            </div>
            <div className="technician-detail-profile-main">
              <h2>{getTechnicianName(selectedTechnician)}</h2>
              <p>{selectedTechnician.specialization ? `${selectedTechnician.specialization} Technician` : 'Technician'}</p>
              <div className="technician-detail-meta">
                <span className="technician-detail-pill">
                  <TechnicianUiIcon name="location" />
                  {selectedTechnician.area || 'No area set'}
                </span>
                <span className="technician-detail-pill">
                  <TechnicianUiIcon name="phone" />
                  {selectedTechnician.contactNumber || 'No contact set'}
                </span>
              </div>
            </div>
            <div className="technician-detail-profile-actions">
              <button
                className="btn technician-header-btn"
                type="button"
                onClick={() => {
                  setTechnicianForm(technicianToForm(selectedTechnician))
                  setTechnicianMode('edit')
                }}
              >
                <TechnicianUiIcon name="edit" />
                Edit Profile
              </button>
            </div>
          </section>

          <section className="technician-detail-info-card">
            <div className="technician-detail-card-heading">
              <h3>Profile Information</h3>
              <span className="technician-detail-heading-icon"><TechnicianUiIcon name="user" /></span>
            </div>
            <div className="technician-detail-list">
              <div className="technician-detail-item"><span>Name</span><strong>{getTechnicianName(selectedTechnician)}</strong></div>
              <div className="technician-detail-item"><span>Email</span><strong>{getTechnicianEmail(selectedTechnician) || 'No email set'}</strong></div>
              <div className="technician-detail-item"><span>Contact</span><strong>{selectedTechnician.contactNumber || 'No contact set'}</strong></div>
              <div className="technician-detail-item"><span>Area</span><strong>{selectedTechnician.area || 'Not set'}</strong></div>
              <div className="technician-detail-item"><span>Specialization</span><strong>{selectedTechnician.specialization || 'Not set'}</strong></div>
              <div className="technician-detail-item"><span>Schedule</span><strong>{formatTechnicianSchedule(selectedTechnician)}</strong></div>
            </div>
          </section>

          <section className="technician-detail-schedule-card">
            <div className="technician-detail-card-heading">
              <h3>Working Hours & Availability</h3>
              <span className="technician-detail-heading-icon"><TechnicianUiIcon name="time" /></span>
            </div>
            <div className="technician-detail-schedule">
              <div className="technician-detail-schedule-row header">
                <span>Day</span>
                <span>Time From</span>
                <span>Time To</span>
              </div>
              {selectedTechnicianScheduleRows.map((row) => (
                <div className="technician-detail-schedule-row" key={row.day}>
                  <span className="technician-detail-day">
                    <span className={`technician-detail-mini-icon ${row.isAvailable ? '' : 'muted'}`}>
                      <TechnicianUiIcon name="calendar" />
                    </span>
                    {row.day}
                  </span>
                  <span className={`technician-detail-time ${row.isAvailable ? '' : 'muted'}`}>
                    {row.isAvailable && <TechnicianUiIcon name="time" />}
                    {row.from}
                  </span>
                  <span className={`technician-detail-time ${row.isAvailable ? '' : 'muted'}`}>{row.to}</span>
                </div>
              ))}
            </div>
          </section>
        </div>
      ) : !isFormMode && (
        <>
          <section className="technician-filter-card">
            <div className="technician-filter-field">
              <label htmlFor="technicianSearch">Search Technician</label>
              <div className="technician-field">
                <TechnicianUiIcon className="technician-field-icon" name="search" />
                <input
                  id="technicianSearch"
                  name="technicianSearch"
                  type="search"
                  value={technicianSearch}
                  onChange={(event) => setTechnicianSearch(event.target.value)}
	                  placeholder="Search Technician"
                />
              </div>
            </div>
          </section>

          <section className="technician-table-card">
            <div className="technician-table-title">
              <h2>Technician List</h2>
            </div>
            <div className="technician-table-wrap">
              <table>
	                <thead><tr><th>Technician</th><th>Area</th><th>Contact Number</th><th>Action</th></tr></thead>
                <tbody>
                  {filteredTechnicians.length === 0 ? (
                    <tr><td colSpan="4">No technicians found.</td></tr>
                  ) : filteredTechnicians.map((technician) => (
                    <tr key={technician.technicianId}>
                      <td>
                        <div className="technician-table-person">
                          <TechnicianAvatar technician={technician} />
                          <div>
                            <button
                              className="reference-link"
                              type="button"
                              onClick={() => { setSelectedTechnician(technician); setTechnicianMode('view') }}
                            >
                              {getTechnicianName(technician)}
                            </button>
                          </div>
                        </div>
                      </td>
                      <td><span className="technician-table-text">{technician.area || 'Not set'}</span></td>
	                      <td><span className="technician-table-text">{technician.contactNumber || 'No contact set'}</span></td>
                      <td>
                        <div className="technician-actions">
                          <button
                            aria-label={`View technician ${getTechnicianName(technician)}`}
                            className="technician-icon-btn"
                            title="View technician"
                            type="button"
                            onClick={() => { setSelectedTechnician(technician); setTechnicianMode('view') }}
                          >
                            <TechnicianUiIcon name="view" />
                          </button>
                          <button
                            aria-label={`Edit technician ${getTechnicianName(technician)}`}
                            className="technician-icon-btn"
                            title="Edit technician"
                            type="button"
                            onClick={() => { setSelectedTechnician(technician); setTechnicianForm(technicianToForm(technician)); setTechnicianMode('edit') }}
                          >
                            <TechnicianUiIcon name="edit" />
                          </button>
                          <button
                            aria-label={`Delete technician ${getTechnicianName(technician)}`}
                            className="technician-icon-btn danger"
                            title="Delete technician"
                            type="button"
                            onClick={() => onDeleteTechnician(technician)}
                          >
                            <TechnicianUiIcon name="delete" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="technician-table-footer">
              Showing {filteredTechnicians.length === 0 ? 0 : 1} to {filteredTechnicians.length} of {technicians.length} technicians
            </div>
          </section>
        </>
      )}
    </div>
  )
}
export function TechnicianPhoto({ technician }) {
  if (!technician?.profilePhoto) return null

  return (
    <div className="technician-view-photo">
      <img src={technician.profilePhoto} alt={`${getTechnicianName(technician)} profile`} />
    </div>
  )
}
export function TechnicianModule({
  module,
  bookings,
  bookingsLoading,
  technician,
  email,
  selectedBooking,
  onRepairReportSubmit,
  onSelectBooking,
  onPaymentStatusChange,
  onStatusChange,
  onNavigate,
  onViewBooking,
}) {
  const [repairReport, setRepairReport] = useState({
    diagnosis: '',
    repairNotes: '',
    partsReplaced: '',
    serviceCost: '',
  })
  const [jobFilters, setJobFilters] = useState({
    date: 'all',
    payment: 'all',
    query: '',
    status: 'all',
  })
  const assignedBookings = bookings.filter(isAssignedTechnicianJob)
  const sortedBookings = [...assignedBookings].sort(compareBookingsByAssignedSchedule)
  const activeBooking = selectedBooking && isAssignedTechnicianJob(selectedBooking)
    ? selectedBooking
    : sortedBookings[0] || null
  const assignedCount = sortedBookings.filter((booking) => String(booking.bookingStatus || '').toUpperCase() === 'ASSIGNED').length
  const completedCount = bookings.filter((booking) => String(booking.bookingStatus || '').toUpperCase() === 'COMPLETED').length
  const todayCount = sortedBookings.filter(isBookingScheduledToday).length
  const technicianName = getTechnicianName(technician) || email || 'technician user'
  const filteredJobs = sortedBookings.filter((booking) => {
    const query = jobFilters.query.trim().toLowerCase()
    const normalizedStatus = String(booking.bookingStatus || 'ASSIGNED').toUpperCase()
    const statusLabel = normalizedStatus === 'ON_THE_WAY'
      ? 'on the way'
      : normalizedStatus === 'IN_PROGRESS' ? 'home repair' : formatServiceName(normalizedStatus).toLowerCase()
    const paymentLabel = getAdminPaymentStatusLabel(booking).toLowerCase()
    const isCompleted = normalizedStatus === 'COMPLETED'
    const searchText = [
      booking.bookingReference,
      getBookingCustomerName(booking),
      formatServiceName(booking.repairCategory),
      booking.fullAddress,
      formatAssignedSchedule(booking),
      statusLabel,
      paymentLabel,
    ].join(' ').toLowerCase()

    return (
      (!query || searchText.includes(query))
      && (jobFilters.status === 'all' || statusLabel === jobFilters.status)
      && (jobFilters.payment === 'all' || paymentLabel === jobFilters.payment)
      && (
        jobFilters.date === 'all'
        || (jobFilters.date === 'today' && isBookingScheduledToday(booking))
        || (jobFilters.date === 'upcoming' && !isBookingScheduledToday(booking) && !isCompleted)
        || (jobFilters.date === 'completed' && isCompleted)
      )
    )
  })

  function selectBooking(event) {
    const booking = sortedBookings.find((item) => item.bookingId === event.target.value) || null
    onSelectBooking(booking)
  }

  function selectAndNavigate(booking, nextModule) {
    onSelectBooking(booking)
    onNavigate(nextModule)
  }

  function updateJobFilter(name, value) {
    setJobFilters((current) => ({ ...current, [name]: value }))
  }

  function resetJobFilters() {
    setJobFilters({ date: 'all', payment: 'all', query: '', status: 'all' })
  }

  function updateRepairReport(event) {
    const { name, value } = event.target
    setRepairReport((current) => ({ ...current, [name]: value }))
  }

  function submitRepairReport(event) {
    event.preventDefault()
    onRepairReportSubmit(repairReport)
  }

  function renderPageHeader(eyebrow, title, copy, action = null) {
    return (
      <section className="tech-page-header">
        <div>
          <div className="tech-eyebrow">{eyebrow}</div>
          <h1>{title}</h1>
          <p>{copy}</p>
        </div>
        {action}
      </section>
    )
  }

  function renderStatusPill(status) {
    const normalizedStatus = String(status || 'ASSIGNED').toUpperCase()
    const label = normalizedStatus === 'ON_THE_WAY'
      ? 'On The Way'
      : normalizedStatus === 'IN_PROGRESS' ? 'Home Repair' : formatServiceName(normalizedStatus)

    return (
      <span className={`tech-status-pill ${statusClass(normalizedStatus)}`}>
        <span />
        {label}
      </span>
    )
  }

  function renderPaymentPill(booking) {
    const label = getAdminPaymentStatusLabel(booking)
    return (
      <span className={`tech-status-pill payment-${getAdminPaymentStatusClass(booking)}`}>
        <span />
        {label}
      </span>
    )
  }

  function renderDetailRow(label, value) {
    return (
      <div className="tech-detail-row">
        <span>{label}</span>
        <strong>{value || 'Not provided'}</strong>
      </div>
    )
  }

  function getBookingAdminNotes(booking) {
    return booking?.adminNotes
      || booking?.adminNote
      || booking?.technicianNotes
      || booking?.assignmentNotes
      || 'No admin notes'
  }

  function renderBookingSelector(label = 'Booking Reference') {
    if (!sortedBookings.length) return null

    return (
      <section className="tech-booking-select-card">
        <label htmlFor={`technicianBookingSelect-${module}`}>{label}</label>
        <div className="tech-select-wrap">
          <select id={`technicianBookingSelect-${module}`} value={activeBooking?.bookingId || ''} onChange={selectBooking}>
            {sortedBookings.map((booking) => (
              <option key={booking.bookingId || booking.bookingReference} value={booking.bookingId}>
                {booking.bookingReference || 'No reference'} - {getBookingCustomerName(booking)}
              </option>
            ))}
          </select>
        </div>
      </section>
    )
  }

  function renderEmptyState(text) {
    return <div className="tech-empty-state">{bookingsLoading ? 'Loading assigned jobs...' : text}</div>
  }

  function renderMapCard(title, copy, booking) {
    return (
      <section className="tech-map-card">
        <div className="tech-map-head">
          <div>
            <h2>{title}</h2>
            <p>{copy}</p>
          </div>
          {booking && (
            <a className="tech-btn tech-btn-soft" href={getGoogleMapsSearchUrl(booking)} target="_blank" rel="noreferrer">
              Open Map
            </a>
          )}
        </div>
        {booking ? (
          <GoogleMapPreview title={title} bookingForm={booking} />
        ) : (
          <div className="tech-map-empty">No assigned customer location available.</div>
        )}
      </section>
    )
  }

  if (module === 'assigned-jobs') {
    return (
      <div className="tech-workspace">
        {renderPageHeader(
          'Assigned Work',
          'Assigned Jobs',
          'Review booking references, customer issues, schedules, locations, current status, and payment state.',
          <button className="tech-btn tech-btn-light" type="button" onClick={resetJobFilters}>
            <TechnicianUiIcon name="time" />
            Reset Filters
          </button>,
        )}

        <section className="tech-filters-card">
          <label className="tech-filter-field" htmlFor="techJobSearch">
            <span>Search Job</span>
            <TechnicianUiIcon name="search" />
            <input
              id="techJobSearch"
              type="search"
              value={jobFilters.query}
              onChange={(event) => updateJobFilter('query', event.target.value)}
              placeholder="Search by reference, customer, issue, or location"
            />
          </label>
          <label className="tech-filter-field" htmlFor="techStatusFilter">
            <span>Status</span>
            <TechnicianUiIcon name="time" />
            <select id="techStatusFilter" value={jobFilters.status} onChange={(event) => updateJobFilter('status', event.target.value)}>
              <option value="all">All Statuses</option>
              <option value="assigned">Assigned</option>
              <option value="on the way">On The Way</option>
              <option value="home repair">Home Repair</option>
              <option value="completed">Completed</option>
            </select>
          </label>
          <label className="tech-filter-field" htmlFor="techPaymentFilter">
            <span>Payment</span>
            <TechnicianUiIcon name="wallet" />
            <select id="techPaymentFilter" value={jobFilters.payment} onChange={(event) => updateJobFilter('payment', event.target.value)}>
              <option value="all">All Payments</option>
              <option value="unpaid">Unpaid</option>
              <option value="paid">Paid</option>
            </select>
          </label>
          <label className="tech-filter-field" htmlFor="techDateFilter">
            <span>Schedule</span>
            <TechnicianUiIcon name="calendar" />
            <select id="techDateFilter" value={jobFilters.date} onChange={(event) => updateJobFilter('date', event.target.value)}>
              <option value="all">All Dates</option>
              <option value="today">Today</option>
              <option value="upcoming">Upcoming</option>
              <option value="completed">Completed</option>
            </select>
          </label>
        </section>

        <section className="tech-table-card">
          <div className="tech-table-head">
            <div>
              <h2>Job List</h2>
              <p>{filteredJobs.length} assigned job{filteredJobs.length === 1 ? '' : 's'} found.</p>
            </div>
          </div>
          <div className="tech-table-wrap">
            <table>
              <thead><tr><th>Reference</th><th>Customer</th><th>Issue</th><th>Schedule</th><th>Location</th><th>Status</th><th>Payment</th><th>Action</th></tr></thead>
              <tbody>
                {bookingsLoading ? (
                  <tr><td colSpan="8">Loading assigned jobs...</td></tr>
                ) : filteredJobs.length > 0 ? filteredJobs.map((booking) => (
                  <tr key={booking.bookingId || booking.bookingReference}>
                    <td>
                      <button className="tech-link" type="button" onClick={() => onViewBooking(booking)}>
                        {booking.bookingReference || 'No reference'}
                      </button>
                    </td>
                    <td>{getBookingCustomerName(booking)}</td>
                    <td>{formatServiceName(booking.repairCategory)}</td>
                    <td>{formatAssignedSchedule(booking)}</td>
                    <td className="wrap-cell">{booking.fullAddress || 'Not set'}</td>
                    <td>{renderStatusPill(booking.bookingStatus)}</td>
                    <td>{renderPaymentPill(booking)}</td>
                    <td>
                      <button className="tech-btn tech-btn-soft tech-btn-full" type="button" onClick={() => selectAndNavigate(booking, 'status')}>
                        Update
                      </button>
                    </td>
                  </tr>
                )) : (
                  <tr><td colSpan="8">No jobs match your search or selected filters.</td></tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="tech-table-footer">
            <span>Showing filtered technician assignments</span>
          </div>
        </section>
      </div>
    )
  }

  if (module === 'customer-details') {
    return (
      <div className="tech-workspace">
        {renderPageHeader('Customer Profile', 'Customer Details', 'Open contact, device, repair issue, and preferred schedule details for the selected job.')}
        {renderBookingSelector()}
        <section className="tech-two-column">
          <div className="tech-content-card">
            <div className="tech-section-head"><div><h2>Customer Details</h2><p>Contact and location information for the selected job.</p></div></div>
            {activeBooking ? (
              <div className="tech-detail-list">
                {renderDetailRow('Name', getBookingCustomerName(activeBooking))}
                {renderDetailRow('Contact Number', activeBooking.customerContactNumber || 'Not available')}
                {renderDetailRow('Complete Address', activeBooking.fullAddress || 'Not set')}
                {renderDetailRow('Reference', activeBooking.bookingReference || 'No reference')}
                <div className="tech-detail-row"><span>Status</span><strong>{renderStatusPill(activeBooking.bookingStatus)}</strong></div>
              </div>
            ) : (
              renderEmptyState('No assigned job selected.')
            )}
          </div>
          <div className="tech-content-card">
            <div className="tech-section-head"><div><h2>Device and Repair Issue</h2><p>Repair scope and payment details.</p></div></div>
            {activeBooking ? (
              <div className="tech-detail-list">
                {renderDetailRow('Device Brand', activeBooking.deviceBrand || 'Not set')}
                {renderDetailRow('Device Model', activeBooking.deviceModel || 'Not set')}
                {renderDetailRow('Repair Issue', formatServiceName(activeBooking.repairCategory))}
                {renderDetailRow('Issue Description', activeBooking.issueDescription || 'Not provided')}
                {renderDetailRow('Preferred Schedule', formatPreferredSchedule(activeBooking))}
                {renderDetailRow('Repair Fee', formatPesoAmount(getAdminBookingAmount(activeBooking)))}
                {renderDetailRow('Admin Notes', getBookingAdminNotes(activeBooking))}
                {renderDetailRow('Payment Method', formatServiceName(activeBooking.paymentMethod || 'CASH'))}
                <div className="tech-detail-row"><span>Payment Status</span><strong>{renderPaymentPill(activeBooking)}</strong></div>
              </div>
            ) : (
              renderEmptyState('Select an assigned job to view repair details.')
            )}
          </div>
        </section>
      </div>
    )
  }

  if (module === 'navigation') {
    return (
      <div className="tech-workspace">
        {renderPageHeader(
          'Customer Route',
          'Navigation',
          'Select a booking reference to view customer address, pinned location, schedule, and map preview.',
        )}
        {renderBookingSelector()}
        <section className="tech-two-column">
          <div className="tech-content-card">
            <div className="tech-section-head"><div><h2>Navigation Details</h2><p>Use the address and schedule before visiting the customer.</p></div></div>
            {activeBooking ? (
              <div className="tech-detail-list">
                {renderDetailRow('Reference', activeBooking.bookingReference || 'No reference')}
                {renderDetailRow('Customer', getBookingCustomerName(activeBooking))}
                {renderDetailRow('Destination', activeBooking.fullAddress || 'Not set')}
                {renderDetailRow('Schedule', formatAssignedSchedule(activeBooking))}
                {renderDetailRow('Repair Fee', formatPesoAmount(getAdminBookingAmount(activeBooking)))}
                {renderDetailRow('Admin Notes', getBookingAdminNotes(activeBooking))}
                {renderDetailRow('Note', 'Call customer when nearby.')}
              </div>
            ) : (
              renderEmptyState('No assigned location available.')
            )}
          </div>
          {renderMapCard('Technician Route', 'Customer pinned address preview.', activeBooking)}
        </section>
      </div>
    )
  }

  if (module === 'repair-report') {
    return (
      <div className="tech-workspace">
        {renderPageHeader('Service Documentation', 'Repair Report', 'Record diagnosis, repair notes, replaced parts, service cost, and final recommendation for admin review.')}
        {renderBookingSelector()}
        <form className="tech-form-card" onSubmit={submitRepairReport}>
          <div className="tech-section-head">
            <div>
              <h2>Repair Report Form</h2>
              <p>Selected Job: <strong>{activeBooking ? `${activeBooking.bookingReference || 'No reference'} - ${getBookingCustomerName(activeBooking)}` : 'No assigned job selected'}</strong></p>
            </div>
          </div>
          {activeBooking ? (
            null
          ) : (
            renderEmptyState('Select an assigned job before submitting a report.')
          )}
          <div className="tech-form-grid">
            <div className="tech-form-group">
              <label htmlFor="diagnosis">Diagnosis</label>
              <textarea id="diagnosis" name="diagnosis" value={repairReport.diagnosis} onChange={updateRepairReport} placeholder="Enter Diagnosis" required />
            </div>
            <div className="tech-form-group">
              <label htmlFor="repairNotes">Repair Notes</label>
              <textarea id="repairNotes" name="repairNotes" value={repairReport.repairNotes} onChange={updateRepairReport} placeholder="Enter Repair Notes" required />
            </div>
            <div className="tech-form-group">
              <label htmlFor="partsReplaced">Parts Replaced</label>
              <input id="partsReplaced" name="partsReplaced" value={repairReport.partsReplaced} onChange={updateRepairReport} placeholder="Enter Parts Replaced" required />
            </div>
            <div className="tech-form-group">
              <label htmlFor="serviceCost">Service Cost</label>
              <input id="serviceCost" name="serviceCost" value={repairReport.serviceCost} onChange={updateRepairReport} placeholder="Enter Service Cost" required />
            </div>
          </div>
          <div className="tech-actions">
            <button className="tech-btn tech-btn-primary" disabled={!activeBooking || String(activeBooking.bookingStatus || '').toUpperCase() !== 'ON_THE_WAY'} type="submit">Submit Report</button>
          </div>
        </form>
      </div>
    )
  }

  if (module === 'status') {
    const currentStatus = String(activeBooking?.bookingStatus || '').toUpperCase()

    return (
      <div className="tech-workspace">
        {renderPageHeader('Job Progress', 'Status', 'Update job progress and payment state so the admin and customer can track the service visit.')}
        {renderBookingSelector()}
        <section className="tech-two-column">
          <div className="tech-content-card">
            <div className="tech-section-head"><div><h2>Update Job Status</h2><p>Current booking information and action buttons.</p></div></div>
            {activeBooking ? (
              <>
                <div className="tech-detail-list">
                  {renderDetailRow('Booking Reference', activeBooking.bookingReference || 'No reference')}
                  <div className="tech-detail-row"><span>Current Status</span><strong>{renderStatusPill(activeBooking.bookingStatus)}</strong></div>
                  <div className="tech-detail-row"><span>Payment Status</span><strong>{renderPaymentPill(activeBooking)}</strong></div>
                  {renderDetailRow('Customer', getBookingCustomerName(activeBooking))}
                  {renderDetailRow('Schedule', formatAssignedSchedule(activeBooking))}
                  {renderDetailRow('Repair Fee', formatPesoAmount(getAdminBookingAmount(activeBooking)))}
                  {renderDetailRow('Admin Notes', getBookingAdminNotes(activeBooking))}
                </div>
                <div className="tech-form-group tech-payment-select">
                  <label htmlFor="technicianPaymentStatus">Update Payment</label>
                  <select
                    id="technicianPaymentStatus"
                    value={getPaymentStatusCode(activeBooking.paymentStatus)}
                    onChange={(event) => onPaymentStatusChange(activeBooking, event.target.value)}
                  >
                    <option value="1">Unpaid</option>
                    <option value="2">Paid</option>
                  </select>
                </div>
                <div className="tech-status-panel">
                  <div className="tech-status-action">
                    <div><strong>Start travel to customer</strong><span>Mark job as On The Way</span></div>
                    <button className="tech-btn tech-btn-soft" disabled={currentStatus !== 'ASSIGNED'} type="button" onClick={() => onStatusChange(activeBooking, 'ON_THE_WAY')}>
                      Going to Customer House
                    </button>
                  </div>
                  <div className="tech-status-action">
                    <div><strong>Complete booking</strong><span>Submit report before completing</span></div>
                    <button className="tech-btn tech-btn-primary" disabled={currentStatus !== 'ON_THE_WAY'} type="button" onClick={() => onStatusChange(activeBooking, 'COMPLETED')}>
                      Mark as Completed
                    </button>
                  </div>
                </div>
              </>
            ) : (
              renderEmptyState('No assigned job selected.')
            )}
          </div>
          <div className="tech-timeline-card">
            <div className="tech-section-head"><div><h2>Status Timeline</h2><p>Flow used by technician side.</p></div></div>
            <div className="tech-timeline">
              <article className={`tech-timeline-step ${currentStatus ? 'done' : ''}`}><h3>Assigned</h3><p>Job assigned by admin and visible in technician account.</p></article>
              <article className={`tech-timeline-step ${currentStatus === 'ON_THE_WAY' ? 'active' : currentStatus === 'COMPLETED' ? 'done' : ''}`}><h3>On The Way</h3><p>Technician is going to the customer house.</p></article>
              <article className={`tech-timeline-step ${currentStatus === 'COMPLETED' ? 'done' : ''}`}><h3>Home Repair</h3><p>Diagnosis and repair are performed at the customer address.</p></article>
              <article className={`tech-timeline-step ${currentStatus === 'COMPLETED' ? 'active done' : ''}`}><h3>Completed</h3><p>Repair report submitted and job marked completed.</p></article>
            </div>
          </div>
        </section>
      </div>
    )
  }

  return (
    <div className="tech-workspace">
      {renderPageHeader(
        'Technician Workspace',
        'Dashboard',
        `Overview of assigned home service phone repair jobs, route details, and today's progress. Signed in as ${technicianName}.`,
        <button className="tech-btn tech-btn-primary" type="button" onClick={() => onNavigate('assigned-jobs')}>
          <TechnicianUiIcon name="view" />
          View Assigned Jobs
        </button>,
      )}
      <section className="tech-stats-grid">
        <article className="tech-stat-card"><span className="tech-stat-icon blue"><TechnicianUiIcon name="view" /></span><div><small>Total Jobs</small><strong>{sortedBookings.length}</strong><p>All jobs assigned to you</p></div></article>
        <article className="tech-stat-card"><span className="tech-stat-icon amber"><TechnicianUiIcon name="time" /></span><div><small>Assigned</small><strong>{assignedCount}</strong><p>Waiting to start</p></div></article>
        <article className="tech-stat-card"><span className="tech-stat-icon green"><TechnicianUiIcon name="calendar" /></span><div><small>Today</small><strong>{todayCount}</strong><p>Scheduled for today</p></div></article>
        <article className="tech-stat-card"><span className="tech-stat-icon purple"><TechnicianUiIcon name="save" /></span><div><small>Completed</small><strong>{completedCount}</strong><p>Finished service visits</p></div></article>
      </section>
      <section className="tech-dashboard-grid">
        <div className="tech-content-card">
          <div className="tech-section-head">
            <div><h2>Current Job</h2><p>Prioritize the active booking and keep admin updated through status changes.</p></div>
            {activeBooking && renderStatusPill(activeBooking.bookingStatus)}
          </div>
          {activeBooking ? (
            <>
              <div className="tech-detail-list">
                {renderDetailRow('Reference', activeBooking.bookingReference || 'No reference')}
                {renderDetailRow('Customer', getBookingCustomerName(activeBooking))}
                {renderDetailRow('Issue', formatServiceName(activeBooking.repairCategory))}
                {renderDetailRow('Location', activeBooking.fullAddress || 'Not set')}
                {renderDetailRow('Schedule', formatAssignedSchedule(activeBooking))}
                {renderDetailRow('Repair Fee', formatPesoAmount(getAdminBookingAmount(activeBooking)))}
                {renderDetailRow('Admin Notes', getBookingAdminNotes(activeBooking))}
                <div className="tech-detail-row"><span>Payment</span><strong>{renderPaymentPill(activeBooking)}</strong></div>
              </div>
              <div className="tech-actions tech-actions-single">
                <button className="tech-btn tech-btn-soft" type="button" onClick={() => onNavigate('navigation')}>Open Navigation</button>
              </div>
            </>
          ) : (
            renderEmptyState('No assigned job yet.')
          )}
        </div>
        {renderMapCard('Route Preview', 'Use this before going to the customer address.', activeBooking)}
      </section>
    </div>
  )
}
export function BookingSelector({ bookings, selectedBooking, onChange }) {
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
export function AdminRepairRequestDetailsPage({ request, onBack }) {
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
          <DetailRow label="Status" value={<span className={`admin-request-status ${getAdminRepairStatusClass(request.bookingStatus)}`}>{getAdminRepairStatusLabel(request.bookingStatus)}</span>} />
          <DetailRow label="Device Type" value={request.deviceBrand} />
          <DetailRow label="Device Model" value={request.deviceModel} />
          <DetailRow label="Repair Issue" value={formatServiceName(request.repairCategory)} />
          <DetailRow label="Issue Description" value={request.issueDescription || 'Not provided'} />
          <DetailRow label="Payment Method" value={formatServiceName(request.paymentMethod || 'CASH')} />
          <DetailRow label="Payment Status" value={getAdminPaymentStatusLabel(request)} />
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

export function AdminRepairRequestEditPage({ form, request, onBack, onChange, onSubmit }) {
  if (!request) {
    return (
      <>
        <PageHeader title="Edit Repair Request" copy="No repair request selected." />
        <button className="btn btn-light table-action" type="button" onClick={onBack}>Back to Repair Request</button>
      </>
    )
  }

  function updateForm(event) {
    const { name, value } = event.target
    onChange((current) => ({
      ...current,
      [name]: name === 'repairFee' ? sanitizeRepairFeeInput(value) : value,
    }))
  }

  return (
    <>
      <section className="page-header booking-detail-header">
        <div>
          <h1>Edit Repair Request</h1>
          <p>Only repair fee, payment method, payment status, repair issue, and status can be edited.</p>
        </div>
        <button className="btn btn-light table-action" type="button" onClick={onBack}>
          Back to Repair Request
        </button>
      </section>

      <form className="card booking-detail-card admin-edit-booking-form" onSubmit={onSubmit}>
        <h2>{request.bookingReference || 'Repair request'}</h2>

        <div className="grid-2">
          <Field label="Reference Number" name="bookingReference" value={request.bookingReference || ''} disabled />
          <Field label="Customer" name="customerName" value={request.customerName || request.customerId || 'Customer'} disabled />
          <Field label="Contact Number" name="customerContactNumber" value={request.customerContactNumber || 'Not available'} disabled />
          <Field label="Device Type" name="deviceBrand" value={request.deviceBrand || ''} disabled />
          <Field label="Device Model" name="deviceModel" value={request.deviceModel || ''} disabled />
          <Field label="Preferred Schedule" name="preferredSchedule" value={formatPreferredSchedule(request)} disabled />
        </div>

        <div className="form-group">
          <label htmlFor="adminEditFullAddress">Complete Address</label>
          <input id="adminEditFullAddress" value={request.fullAddress || ''} disabled readOnly />
        </div>

        <div className="form-group">
          <label htmlFor="adminEditIssueDescription">Issue Description</label>
          <textarea id="adminEditIssueDescription" value={request.issueDescription || ''} disabled readOnly />
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="adminRepairCategory">Repair Issue</label>
            <select id="adminRepairCategory" name="repairCategory" value={form.repairCategory} onChange={updateForm} required>
              <option value="SCREEN_REPAIR">Screen Damage</option>
              <option value="BATTERY_REPLACEMENT">Battery Issue</option>
              <option value="CHARGING_PORT">Charging Port Issue</option>
              <option value="SOFTWARE_ISSUE">Software Problem</option>
              <option value="WATER_DAMAGE">Water Damage</option>
            </select>
          </div>
          <Field
            label="Repair Fee"
            name="repairFee"
            inputMode="decimal"
            pattern="^[0-9]+(\\.[0-9]{1,2})?$"
            value={form.repairFee}
            onChange={updateForm}
            placeholder="Enter Repair Fee"
            required
          />
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="adminPaymentMethod">Payment Method</label>
            <select id="adminPaymentMethod" name="paymentMethod" value={form.paymentMethod} onChange={updateForm} required>
              <option value="CASH">Cash</option>
              <option value="GCASH">GCash</option>
              <option value="BANK_TRANSFER">Bank Transfer</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="adminPaymentStatus">Payment Status</label>
            <select id="adminPaymentStatus" name="paymentStatus" value={form.paymentStatus} onChange={updateForm} required>
              <option value="1">Unpaid</option>
              <option value="2">Paid</option>
            </select>
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="adminBookingStatus">Status</label>
            <select id="adminBookingStatus" name="bookingStatus" value={form.bookingStatus} onChange={updateForm} required>
              <option value="ASSIGNED">Assigned</option>
              <option value="ON_THE_WAY">In Progress</option>
              <option value="COMPLETED">Completed</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>
        </div>

        <div className="actions">
          <button className="btn" type="submit">Save Changes</button>
          <button className="btn btn-light" type="button" onClick={onBack}>Cancel</button>
        </div>
      </form>
    </>
  )
}
