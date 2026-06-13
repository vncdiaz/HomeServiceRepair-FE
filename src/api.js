const API_BASE_URL = import.meta.env?.VITE_API_BASE_URL || 'http://localhost:8080'

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  })

  const contentType = response.headers.get('content-type')
  const payload = contentType?.includes('application/json')
    ? await response.json()
    : null

  if (!response.ok || payload?.success === false) {
    throw new Error(payload?.message || `Request failed with ${response.status}`)
  }

  return payload
}

function authHeaders(token) {
  return {
    Authorization: `Bearer ${token}`,
  }
}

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

export function getCustomerBookings(customerId, token) {
  return request(`/bookings/customer/${customerId}`, {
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

export function deleteBooking(bookingId, token) {
  return request(`/bookings/${bookingId}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  })
}

export function getTechnicians(token) {
  return request('/technicians', {
    headers: authHeaders(token),
  })
}

export function createTechnician(data, token) {
  return request('/technicians', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(data),
  })
}

export function updateTechnician(technicianId, data, token) {
  return request(`/technicians/${technicianId}`, {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify(data),
  })
}

export function deleteTechnician(technicianId, token) {
  return request(`/technicians/${technicianId}`, {
    method: 'DELETE',
    headers: authHeaders(token),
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
