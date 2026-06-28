import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'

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
  getTechnicians,
  isUnauthorizedError,
  loginAdmin,
  loginCustomer,
  loginTechnician,
  registerCustomer,
  resetCustomerPassword,
  searchLocationCoordinates,
  searchLocationSuggestions,
  updateAdminBooking,
  updateBooking,
  updateBookingPaymentStatus,
  updateBookingStatus,
  updateCustomerProfile,
  updateTechnician,
  verifyCustomerOtp,
} from '../src/api.js'

const originalFetch = globalThis.fetch

afterEach(() => {
  globalThis.fetch = originalFetch
})

function mockJsonResponse(payload, ok = true, status = 200) {
  return {
    ok,
    status,
    headers: {
      get: () => 'application/json',
    },
    json: async () => payload,
  }
}

test('loginCustomer posts credentials to the backend login endpoint', async () => {
  const calls = []
  globalThis.fetch = async (...args) => {
    calls.push(args)
    return mockJsonResponse({
      success: true,
      message: 'Login successful.',
      data: { token: 'jwt-token' },
    })
  }

  const result = await loginCustomer({
    email: 'customer@example.com',
    password: 'secret',
  })

  assert.equal(result.data.token, 'jwt-token')
  assert.equal(calls[0][0], 'http://localhost:8080/auth/login')
  assert.equal(calls[0][1].method, 'POST')
  assert.equal(calls[0][1].body, JSON.stringify({
    email: 'customer@example.com',
    password: 'secret',
  }))
})

test('admin and technician login use the shared backend login endpoint', async () => {
  const calls = []
  globalThis.fetch = async (...args) => {
    calls.push(args)
    return mockJsonResponse({
      success: true,
      message: 'Login successful.',
      data: { token: 'jwt-token' },
    })
  }

  await loginAdmin({ email: 'admin@example.com', password: 'secret' })
  await loginTechnician({ email: 'tech@example.com', password: 'secret' })

  assert.equal(calls[0][0], 'http://localhost:8080/auth/login')
  assert.equal(calls[0][1].method, 'POST')
  assert.equal(calls[0][1].body, JSON.stringify({
    email: 'admin@example.com',
    password: 'secret',
  }))
  assert.equal(calls[1][0], 'http://localhost:8080/auth/login')
  assert.equal(calls[1][1].method, 'POST')
  assert.equal(calls[1][1].body, JSON.stringify({
    email: 'tech@example.com',
    password: 'secret',
  }))
})

test('customer registration, verification, and password reset use auth endpoints', async () => {
  const paths = []
  globalThis.fetch = async (url) => {
    paths.push(url)
    return mockJsonResponse({ success: true, message: 'OK', data: {} })
  }

  await registerCustomer({ email: 'new@example.com' })
  await verifyCustomerOtp({ email: 'new@example.com', otpCode: '123456' })
  await forgotCustomerPassword({ email: 'new@example.com' })
  await resetCustomerPassword({
    email: 'new@example.com',
    otpCode: '123456',
    newPassword: 'new-secret',
  })
  await changeTechnicianPassword({
    email: 'tech@example.com',
    newPassword: 'new-tech-secret',
  })

  assert.deepEqual(paths, [
    'http://localhost:8080/auth/register/customer',
    'http://localhost:8080/auth/verify-otp',
    'http://localhost:8080/auth/customer/forgot-password',
    'http://localhost:8080/auth/customer/reset-password',
    'http://localhost:8080/auth/technician/change-password',
  ])
})

test('booking requests include bearer authorization', async () => {
  const calls = []
  globalThis.fetch = async (...args) => {
    calls.push(args)
    return mockJsonResponse({ success: true, message: 'OK', data: [] })
  }

  await getCustomerBookings('customer-1', 'token-1')
  await createBooking({ customerId: 'customer-1' }, 'token-2')
  await updateBooking('booking-1', { customerId: 'customer-1' }, 'token-3')
  await deleteBooking('booking-2', 'token-4')
  await getAllBookings('token-5')
  await assignTechnicianToBooking('booking-3', { technicianId: 'tech-1', repairFee: 1500 }, 'token-6')
  await updateBookingStatus('booking-4', 'APPROVED', 'token-7')
  await updateAdminBooking('booking-5', { repairFee: 1800, paymentMethod: 'GCASH', paymentStatus: '2', repairCategory: 'SCREEN_REPAIR', bookingStatus: 'ON_THE_WAY' }, 'token-8')
  await updateBookingPaymentStatus('booking-6', '1', 'token-9')

  assert.equal(calls[0][0], 'http://localhost:8080/bookings/customer/customer-1')
  assert.equal(calls[0][1].headers.Authorization, 'Bearer token-1')
  assert.equal(calls[1][0], 'http://localhost:8080/bookings/save')
  assert.equal(calls[1][1].method, 'POST')
  assert.equal(calls[1][1].headers.Authorization, 'Bearer token-2')
  assert.equal(calls[2][0], 'http://localhost:8080/bookings/booking-1')
  assert.equal(calls[2][1].method, 'PUT')
  assert.equal(calls[2][1].headers.Authorization, 'Bearer token-3')
  assert.equal(calls[3][0], 'http://localhost:8080/bookings/booking-2')
  assert.equal(calls[3][1].method, 'DELETE')
  assert.equal(calls[3][1].headers.Authorization, 'Bearer token-4')
  assert.equal(calls[4][0], 'http://localhost:8080/bookings/findAll')
  assert.equal(calls[4][1].headers.Authorization, 'Bearer token-5')
  assert.equal(calls[5][0], 'http://localhost:8080/bookings/assign/booking-3')
  assert.equal(calls[5][1].method, 'POST')
  assert.equal(calls[5][1].headers.Authorization, 'Bearer token-6')
  assert.equal(calls[5][1].body, JSON.stringify({ technicianId: 'tech-1', repairFee: 1500 }))
  assert.equal(calls[6][0], 'http://localhost:8080/bookings/update-status/booking-4')
  assert.equal(calls[6][1].method, 'POST')
  assert.equal(calls[6][1].headers.Authorization, 'Bearer token-7')
  assert.equal(calls[6][1].body, JSON.stringify({ bookingStatus: 'APPROVED' }))
  assert.equal(calls[7][0], 'http://localhost:8080/bookings/admin/booking-5')
  assert.equal(calls[7][1].method, 'PUT')
  assert.equal(calls[7][1].headers.Authorization, 'Bearer token-8')
  assert.equal(calls[7][1].body, JSON.stringify({ repairFee: 1800, paymentMethod: 'GCASH', paymentStatus: '2', repairCategory: 'SCREEN_REPAIR', bookingStatus: 'ON_THE_WAY' }))
  assert.equal(calls[8][0], 'http://localhost:8080/bookings/update-payment-status/booking-6')
  assert.equal(calls[8][1].method, 'POST')
  assert.equal(calls[8][1].headers.Authorization, 'Bearer token-9')
  assert.equal(calls[8][1].body, JSON.stringify({ paymentStatus: '1' }))
})

test('technician add, edit, and delete requests use admin endpoints without password payloads', async () => {
  const calls = []
  globalThis.fetch = async (...args) => {
    calls.push(args)
    return mockJsonResponse({ success: true, message: 'OK', data: {} })
  }
  const technician = {
    email: 'tech@example.com',
    password: 'should-not-be-sent',
    firstName: 'Adrian',
    lastName: 'Santos',
    contactNumber: '09171234567',
    area: 'General Trias',
    specialization: 'Screen Repair',
    availabilityStatus: 'AVAILABLE',
    availableDays: 'Monday',
    availableStartTime: '09:00',
    availableEndTime: '17:00',
  }

  await getTechnicians('token-1')
  await createTechnician(technician, 'token-2')
  await updateTechnician('tech-1', technician, 'token-3')
  await deleteTechnician('tech-1', 'token-4')

  assert.equal(calls[0][0], 'http://localhost:8080/technicians')
  assert.equal(calls[0][1].headers.Authorization, 'Bearer token-1')
  assert.equal(calls[1][0], 'http://localhost:8080/technicians')
  assert.equal(calls[1][1].method, 'POST')
  assert.equal(calls[1][1].headers.Authorization, 'Bearer token-2')
  assert.equal(JSON.parse(calls[1][1].body).password, undefined)
  assert.equal(calls[2][0], 'http://localhost:8080/technicians/tech-1')
  assert.equal(calls[2][1].method, 'PUT')
  assert.equal(calls[2][1].headers.Authorization, 'Bearer token-3')
  assert.equal(JSON.parse(calls[2][1].body).password, undefined)
  assert.equal(calls[3][0], 'http://localhost:8080/technicians/tech-1')
  assert.equal(calls[3][1].method, 'DELETE')
  assert.equal(calls[3][1].headers.Authorization, 'Bearer token-4')
})

test('customer profile and feedback requests use customer endpoints', async () => {
  const calls = []
  globalThis.fetch = async (...args) => {
    calls.push(args)
    return mockJsonResponse({ success: true, message: 'OK', data: {} })
  }

  await updateCustomerProfile('customer-1', { firstName: 'Ada' }, 'token-1')
  await getCustomerFeedbacks('customer-1', 'token-2')
  await createFeedback({ bookingId: 'booking-1', customerId: 'customer-1', rating: 5, comment: 'Great service.' }, 'token-3')

  assert.equal(calls[0][0], 'http://localhost:8080/customers/customer-1')
  assert.equal(calls[0][1].method, 'PUT')
  assert.equal(calls[0][1].headers.Authorization, 'Bearer token-1')
  assert.equal(calls[0][1].body, JSON.stringify({ firstName: 'Ada' }))
  assert.equal(calls[1][0], 'http://localhost:8080/feedbacks/customer/customer-1')
  assert.equal(calls[1][1].headers.Authorization, 'Bearer token-2')
  assert.equal(calls[2][0], 'http://localhost:8080/feedbacks')
  assert.equal(calls[2][1].method, 'POST')
  assert.equal(calls[2][1].headers.Authorization, 'Bearer token-3')
})

test('searchLocationCoordinates returns address and hidden booking coordinates', async () => {
  const calls = []
  globalThis.fetch = async (...args) => {
    calls.push(args)
    return mockJsonResponse([
      {
        display_name: 'General Trias, Cavite, Philippines',
        lat: '14.321',
        lon: '120.907',
      },
    ])
  }

  const location = await searchLocationCoordinates('General Trias Cavite')

  assert.equal(calls[0][0], 'https://nominatim.openstreetmap.org/search?format=json&limit=5&q=General%20Trias%20Cavite')
  assert.equal(calls[0][1].headers.Accept, 'application/json')
  assert.deepEqual(location, {
    address: 'General Trias, Cavite, Philippines',
    latitude: '14.321',
    longitude: '120.907',
  })
})

test('searchLocationSuggestions returns multiple selectable locations', async () => {
  globalThis.fetch = async () => mockJsonResponse([
    {
      display_name: 'General Trias, Cavite, Philippines',
      lat: '14.321',
      lon: '120.907',
    },
    {
      display_name: 'General Trias City Hall, Cavite, Philippines',
      lat: '14.283',
      lon: '120.881',
    },
  ])

  const suggestions = await searchLocationSuggestions('General Trias')

  assert.deepEqual(suggestions, [
    {
      address: 'General Trias, Cavite, Philippines',
      latitude: '14.321',
      longitude: '120.907',
    },
    {
      address: 'General Trias City Hall, Cavite, Philippines',
      latitude: '14.283',
      longitude: '120.881',
    },
  ])
})

test('searchLocationSuggestions retries Philippine addresses with country context', async () => {
  const calls = []
  globalThis.fetch = async (...args) => {
    calls.push(args)

    if (calls.length === 1) return mockJsonResponse([])

    return mockJsonResponse([
      {
        display_name: 'SM City Santa Mesa, Quezon City, Metro Manila, Philippines',
        lat: '14.6042',
        lon: '121.0189',
      },
    ])
  }

  const suggestions = await searchLocationSuggestions('sm sta mesa')

  assert.equal(calls[0][0], 'https://nominatim.openstreetmap.org/search?format=json&limit=5&q=sm%20sta%20mesa')
  assert.equal(calls[1][0], 'https://nominatim.openstreetmap.org/search?format=json&limit=5&q=sm%20sta%20mesa%20Philippines')
  assert.deepEqual(suggestions, [
    {
      address: 'SM City Santa Mesa, Quezon City, Metro Manila, Philippines',
      latitude: '14.6042',
      longitude: '121.0189',
    },
  ])
})

test('searchLocationCoordinates throws when no location matches', async () => {
  globalThis.fetch = async () => mockJsonResponse([])

  await assert.rejects(
    () => searchLocationCoordinates('not a real location'),
    /Location was not found/,
  )
})

test('API helpers throw backend messages for failed responses', async () => {
  globalThis.fetch = async () => mockJsonResponse({
    success: false,
    message: 'Invalid email or password.',
    data: null,
  }, false, 401)

  await assert.rejects(
    () => loginCustomer({ email: 'bad@example.com', password: 'wrong' }),
    /Invalid email or password\./,
  )
})

test('API helpers identify expired access tokens from unauthorized responses', async () => {
  globalThis.fetch = async () => mockJsonResponse({
    success: false,
    message: 'Invalid or expired token.',
    data: null,
  }, false, 401)

  await assert.rejects(
    () => getAllBookings('expired-token'),
    (error) => {
      assert.equal(isUnauthorizedError(error), true)
      assert.equal(error.message, 'Invalid or expired token.')
      return true
    },
  )
})

test('assignTechnicianToBooking retries the compatibility endpoint on not found', async () => {
  const calls = []
  globalThis.fetch = async (...args) => {
    calls.push(args)

    if (calls.length === 1) {
      return mockJsonResponse({ success: false, message: 'Request failed with 404' }, false, 404)
    }

    return mockJsonResponse({ success: true, message: 'Assigned', data: { bookingId: 'booking-1' } })
  }

  const result = await assignTechnicianToBooking('booking-1', { technicianId: 'tech-1' }, 'token-1')

  assert.equal(result.message, 'Assigned')
  assert.equal(calls[0][0], 'http://localhost:8080/bookings/assign/booking-1')
  assert.equal(calls[1][0], 'http://localhost:8080/bookings/assign-technician/booking-1')
  assert.equal(calls[1][1].headers.Authorization, 'Bearer token-1')
})

test('updateAdminBooking retries the compatibility endpoint on not found', async () => {
  const calls = []
  globalThis.fetch = async (...args) => {
    calls.push(args)

    if (calls.length === 1) {
      return mockJsonResponse({ success: false, message: 'Request failed with 404' }, false, 404)
    }

    return mockJsonResponse({ success: true, message: 'Updated', data: { bookingId: 'booking-1' } })
  }

  const payload = { repairFee: 1800, paymentMethod: 'GCASH', repairCategory: 'SCREEN_REPAIR', bookingStatus: 'ON_THE_WAY' }
  const result = await updateAdminBooking('booking-1', payload, 'token-1')

  assert.equal(result.message, 'Updated')
  assert.equal(calls[0][0], 'http://localhost:8080/bookings/admin/booking-1')
  assert.equal(calls[1][0], 'http://localhost:8080/bookings/admin-update/booking-1')
  assert.equal(calls[1][1].headers.Authorization, 'Bearer token-1')
  assert.equal(calls[1][1].body, JSON.stringify(payload))
})
