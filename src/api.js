import { authHeaders, isUnauthorizedError, request } from './service/ClientConfig.js'

export { isUnauthorizedError }

export function loginCustomer(data) {
  return request('/auth/login', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export function loginAdmin(data) {
  return request('/auth/login', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export function loginTechnician(data) {
  return request('/auth/login', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export function registerCustomer(data) {
  return request('/auth/register/customer', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export function verifyCustomerOtp(data) {
  return request('/auth/verify-otp', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export function forgotCustomerPassword(data) {
  return request('/auth/customer/forgot-password', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export function resetCustomerPassword(data) {
  return request('/auth/customer/reset-password', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export function changeTechnicianPassword(data) {
  return request('/auth/technician/change-password', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export function changeTemporaryPassword(data) {
  return request('/auth/change-temporary-password', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export function getCustomerBookings(customerId, token) {
  return request(`/bookings/customer/${customerId}`, {
    headers: authHeaders(token),
  })
}

export function getAllBookings(token) {
  return request('/bookings/findAll', {
    headers: authHeaders(token),
  })
}

export function getTechnicianBookings(technicianId, token) {
  return request(`/bookings/technician/${technicianId}`, {
    headers: authHeaders(token),
  })
}

export function createBooking(data, token) {
  return request('/bookings/save', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(data),
  })
}

export function updateBooking(bookingId, data, token) {
  return request(`/bookings/${bookingId}`, {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify(data),
  })
}

export function updateAdminBooking(bookingId, data, token) {
  const options = {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify(data),
  }

  return request(`/bookings/admin/${bookingId}`, options)
    .catch((error) => {
      if (!/404/.test(error.message)) throw error

      return request(`/bookings/admin-update/${bookingId}`, options)
    })
}

export function deleteBooking(bookingId, token, version) {
  const query = version === undefined || version === null ? '' : `?version=${encodeURIComponent(version)}`
  return request(`/bookings/${bookingId}${query}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  })
}

export function assignTechnicianToBooking(bookingId, data, token) {
  const options = {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(data),
  }

  return request(`/bookings/assign/${bookingId}`, options)
    .catch((error) => {
      if (!/404/.test(error.message)) throw error

      return request(`/bookings/assign-technician/${bookingId}`, options)
    })
}

export function updateBookingStatus(bookingId, bookingStatus, token, version) {
  return request(`/bookings/update-status/${bookingId}`, {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({ bookingStatus, version }),
  })
}

export function updateBookingPaymentStatus(bookingId, paymentStatus, token, version) {
  return request(`/bookings/update-payment-status/${bookingId}`, {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({ paymentStatus, version }),
  })
}

export function getTechnicians(token) {
  return request('/technicians', {
    headers: authHeaders(token),
  })
}

function technicianPayload(data) {
  const payload = { ...(data || {}) }
  delete payload.password
  return payload
}

export function createTechnician(data, token) {
  return request('/technicians', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(technicianPayload(data)),
  })
}

export function updateTechnician(technicianId, data, token) {
  return request(`/technicians/${technicianId}`, {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify(technicianPayload(data)),
  })
}

export function deleteTechnician(technicianId, token, version) {
  const query = version === undefined || version === null ? '' : `?version=${encodeURIComponent(version)}`
  return request(`/technicians/${technicianId}${query}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  })
}

export function updateCustomerProfile(customerId, data, token) {
  return request(`/customers/${customerId}`, {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify(data),
  })
}

export function getCustomerFeedbacks(customerId, token) {
  return request(`/feedbacks/customer/${customerId}`, {
    headers: authHeaders(token),
  })
}

export function createFeedback(data, token) {
  return request('/feedbacks', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(data),
  })
}

async function fetchLocationSuggestions(query) {
  const response = await fetch(
    `https://nominatim.openstreetmap.org/search?format=json&limit=5&q=${encodeURIComponent(query)}`,
    {
      headers: {
        Accept: 'application/json',
      },
    },
  )

  if (!response.ok) {
    throw new Error(`Location search failed with ${response.status}`)
  }

  return response.json()
}

export async function searchLocationSuggestions(query) {
  let results = await fetchLocationSuggestions(query)

  if (results.length === 0 && !/\bphilippines\b/i.test(query)) {
    results = await fetchLocationSuggestions(`${query} Philippines`)
  }

  if (results.length === 0) {
    throw new Error('Location was not found. Try a more complete address.')
  }

  return results.map((location) => ({
    address: location.display_name,
    latitude: location.lat,
    longitude: location.lon,
  }))
}

export async function searchLocationCoordinates(query) {
  const suggestions = await searchLocationSuggestions(query)
  return suggestions[0]
}
