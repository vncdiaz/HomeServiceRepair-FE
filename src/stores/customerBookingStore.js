export const initialFeedbackForm = {
  bookingId: '',
  rating: '5',
  comment: '',
}

export const mapboxAccessToken = import.meta.env?.VITE_MAPBOX_ACCESS_TOKEN || ''

export const defaultMapboxLocation = {
  latitude: '14.3214',
  longitude: '120.9073',
  label: 'General Trias Cavite Philippines',
}

export function getMapboxLocation({ latitude, longitude, mapSearch, fullAddress }, customer, useAddressFallback = true) {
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

export function getMapboxSearchUrl({ latitude, longitude, mapSearch, fullAddress }, customer, useAddressFallback = true) {
  const location = getMapboxLocation({ latitude, longitude, mapSearch, fullAddress }, customer, useAddressFallback)

  if (latitude && longitude) {
    return `https://www.mapbox.com/search?query=${encodeURIComponent(`${location.latitude},${location.longitude}`)}`
  }

  return `https://www.mapbox.com/search?query=${encodeURIComponent(location.label)}`
}

export function getGoogleMapsEmbedUrl({ latitude, longitude, mapSearch, fullAddress }, customer, useAddressFallback = true) {
  const location = latitude && longitude
    ? `${latitude},${longitude}`
    : mapSearch || (useAddressFallback ? fullAddress || customer?.address : '') || 'General Trias Cavite Philippines'

  return `https://www.google.com/maps?q=${encodeURIComponent(location)}&output=embed`
}

export function getGoogleMapsSearchUrl({ latitude, longitude, mapSearch, fullAddress }, customer, useAddressFallback = true) {
  const location = latitude && longitude
    ? `${latitude},${longitude}`
    : mapSearch || (useAddressFallback ? fullAddress || customer?.address : '') || 'General Trias Cavite Philippines'

  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}`
}

export function isValidCoordinate(latitude, longitude) {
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

export function parsePinnedLocationCoordinates(value) {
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

export function prepareBookingForSubmit(bookingForm, customer) {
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

export function buildBookingPayload(bookingForm, customer) {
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

export function getTomorrowDateInputValue() {
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  return formatDateInputValue(tomorrow)
}

export function formatDateInputValue(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function isFutureBookingDate(value) {
  if (!value) return false
  return value >= getTomorrowDateInputValue()
}

export function bookingToForm(booking) {
  return {
    version: booking.version,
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

export function getBookingCustomerName(booking) {
  return booking?.customerName || 'Customer name unavailable'
}

export function getCustomerBookingTechnicianName(booking) {
  return booking?.technicianName
    || booking?.assignedTechnicianName
    || booking?.technician?.name
    || [booking?.technician?.firstName, booking?.technician?.lastName].filter(Boolean).join(' ')
    || 'Pending'
}

export function isAssignedTechnicianJob(booking) {
  return ['ASSIGNED', 'ON_THE_WAY'].includes(String(booking?.bookingStatus || '').toUpperCase())
}

export function formatAssignedSchedule(booking) {
  if (booking?.assignedSchedule) return formatDateTime(booking.assignedSchedule)
  return formatPreferredSchedule(booking)
}

export function compareBookingsByAssignedSchedule(first, second) {
  const firstTime = getAssignedScheduleTime(first)
  const secondTime = getAssignedScheduleTime(second)
  return firstTime - secondTime
}

export function getAssignedScheduleTime(booking) {
  if (booking?.assignedSchedule) {
    const timestamp = Date.parse(booking.assignedSchedule)
    if (Number.isFinite(timestamp)) return timestamp
  }

  return getPreferredScheduleTime(booking)
}

export function isBookingScheduledToday(booking) {
  const scheduleTime = getAssignedScheduleTime(booking)
  if (!scheduleTime) return false

  const scheduledDate = new Date(scheduleTime)
  const today = new Date()

  return scheduledDate.getFullYear() === today.getFullYear()
    && scheduledDate.getMonth() === today.getMonth()
    && scheduledDate.getDate() === today.getDate()
}

export function compareBookingsByUpdatedDate(first, second) {
  const firstTime = getBookingUpdatedTime(first)
  const secondTime = getBookingUpdatedTime(second)

  return secondTime - firstTime
}

export function getBookingUpdatedTime(booking) {
  const timestamp = Date.parse(booking?.updatedAt || booking?.createdAt || '')

  return Number.isFinite(timestamp) ? timestamp : 0
}

export function getPreferredScheduleTime(booking) {
  const preferredDate = booking?.preferredDate || ''
  const preferredTime = booking?.preferredTime || '00:00:00'
  const normalizedTime = String(preferredTime).length === 5
    ? `${preferredTime}:00`
    : preferredTime
  const timestamp = Date.parse(`${preferredDate}T${normalizedTime}`)

  return Number.isFinite(timestamp) ? timestamp : 0
}

export function formatPreferredSchedule(booking) {
  const date = formatDisplayDate(booking?.preferredDate)
  const time = booking?.preferredTime ? String(booking.preferredTime).slice(0, 5) : 'Not set'
  return `${date} ${time}`
}

export function formatDisplayDate(value) {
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

export function isPendingBooking(booking) {
  return String(booking?.bookingStatus || '').toUpperCase() === 'PENDING'
}

export function getPendingRepairRequests(bookings = []) {
  return bookings
    .filter((booking) => String(booking.bookingStatus || '').toUpperCase() === 'PENDING')
    .sort((first, second) => getPreferredScheduleTime(second) - getPreferredScheduleTime(first))
}

export function getAssignableRepairRequests(bookings = []) {
  return bookings
    .filter((booking) => String(booking.bookingStatus || '').toUpperCase() === 'APPROVED')
    .sort((first, second) => getPreferredScheduleTime(second) - getPreferredScheduleTime(first))
}

export function formatServiceName(value) {
  return String(value || '')
    .toLowerCase()
    .split('_')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

export function statusClass(status) {
  const normalized = String(status || '').toLowerCase()

  if (normalized === 'completed') return 'completed'
  if (normalized === 'on_the_way') return 'on-the-way'
  if (normalized === 'assigned') return 'assigned'
  if (normalized === 'approved') return 'approved'
  if (normalized === 'cancelled') return 'cancelled'
  return 'pending'
}

export function formatDateTime(value) {
  if (!value) return ''
  return String(value).replace('T', ' ')
}
