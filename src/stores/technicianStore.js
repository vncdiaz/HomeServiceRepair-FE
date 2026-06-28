export const initialTechnicianForm = {
  version: null,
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

export const initialAssignTechnicianForm = {
  bookingId: '',
  technicianId: '',
  assignedSchedule: '',
  repairFee: '',
  adminNotes: '',
}

export const technicianAvailabilityDays = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
]

export const calendarWeekDays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

export function getTechnicianName(technician) {
  return [technician?.firstName, technician?.lastName].filter(Boolean).join(' ')
}

export function formatTechnicianSchedule(technician) {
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

export function formatTechnicianDayRange(selectedDays) {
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

export function getSelectedTechnicianDays(value) {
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

export function normalizeTechnicianDay(value) {
  const normalized = String(value || '').trim().toLowerCase()
  return technicianAvailabilityDays.find((day) => day.toLowerCase() === normalized) || ''
}

export function expandTechnicianDayRange(startDay, endDay) {
  const start = technicianAvailabilityDays.indexOf(normalizeTechnicianDay(startDay))
  const end = technicianAvailabilityDays.indexOf(normalizeTechnicianDay(endDay))

  if (start < 0 || end < 0) return []
  if (start <= end) return technicianAvailabilityDays.slice(start, end + 1)

  return [
    ...technicianAvailabilityDays.slice(start),
    ...technicianAvailabilityDays.slice(0, end + 1),
  ]
}

export function getBookingPreferredDateTimeLocal(booking) {
  if (!booking?.preferredDate || !booking?.preferredTime) return ''
  return `${booking.preferredDate}T${String(booking.preferredTime).slice(0, 5)}`
}

export function getBookingPreferredDay(booking) {
  if (!booking?.preferredDate) return ''

  const date = new Date(`${booking.preferredDate}T00:00:00`)
  if (Number.isNaN(date.getTime())) return ''

  return calendarWeekDays[date.getDay()]
}

export function isTechnicianAvailableForBooking(technician, booking) {
  const preferredDay = getBookingPreferredDay(booking)
  const preferredTime = booking?.preferredTime ? String(booking.preferredTime).slice(0, 5) : ''

  if (!preferredDay || !preferredTime) return false
  if (!getSelectedTechnicianDays(technician?.availableDays).includes(preferredDay)) return false

  const daySchedule = getTechnicianAvailabilityHours(technician)[preferredDay] || {}
  const startTime = daySchedule.startTime || ''
  const endTime = daySchedule.endTime || ''

  return Boolean(startTime && endTime && preferredTime >= startTime && preferredTime <= endTime)
}

export function getTechnicianAvailabilityHours(technician) {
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
  const hasStructuredHours = Object.keys(normalizedHours).length > 0

  selectedDays.forEach((day) => {
    const daySchedule = normalizedHours[day] || {}
    normalizedHours[day] = {
      startTime: daySchedule.startTime ? String(daySchedule.startTime).slice(0, 5) : (!hasStructuredHours && technician?.availableStartTime ? String(technician.availableStartTime).slice(0, 5) : ''),
      endTime: daySchedule.endTime ? String(daySchedule.endTime).slice(0, 5) : (!hasStructuredHours && technician?.availableEndTime ? String(technician.availableEndTime).slice(0, 5) : ''),
    }
  })

  return normalizedHours
}

export function normalizeTechnicianSchedule(technician) {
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

export function technicianToForm(technician) {
  return normalizeTechnicianSchedule({
    ...initialTechnicianForm,
    ...technician,
    availabilityStatus: technician.availabilityStatus || 'AVAILABLE',
    availableStartTime: technician.availableStartTime ? String(technician.availableStartTime).slice(0, 5) : '',
    availableEndTime: technician.availableEndTime ? String(technician.availableEndTime).slice(0, 5) : '',
  })
}
