import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import React from 'react'
import { renderToString } from 'react-dom/server'
import { createServer } from 'vite'

import { clearBookingFields, getEmptyBookingForm } from '../src/bookingForm.js'

let vite
let App

const storage = new Map()

before(async () => {
  globalThis.localStorage = {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
    removeItem: (key) => storage.delete(key),
    clear: () => storage.clear(),
  }

  vite = await createServer({
    server: { middlewareMode: true },
    appType: 'custom',
    logLevel: 'silent',
  })

  App = (await vite.ssrLoadModule('/src/App.jsx')).default
})

after(async () => {
  storage.clear()
  await vite?.close()
})

function renderApp(props) {
  storage.clear()
  return renderToString(React.createElement(App, props))
}

function textContent(html) {
  return html.replaceAll('<!-- -->', '')
}

test('clearBookingFields resets every booking input and location suggestion', () => {
  let bookingForm = {
    deviceBrand: 'Samsung',
    deviceModel: 'Galaxy A55',
    repairCategory: 'CHARGING_PORT',
    issueDescription: 'Charging port is loose.',
    fullAddress: '123 Main Street, Barangay Uno, Cavite',
    mapSearch: '14.321,120.907',
    pinnedLocation: 'https://www.google.com/maps/search/?api=1&query=14.321%2C120.907',
    latitude: '14.321',
    longitude: '120.907',
    preferredDate: '2026-06-16',
    preferredTime: '09:00',
  }
  let suggestions = [{ address: 'Old pin', latitude: '14.321', longitude: '120.907' }]

  clearBookingFields(
    (nextForm) => {
      bookingForm = nextForm
    },
    (nextSuggestions) => {
      suggestions = nextSuggestions
    },
  )

  assert.deepEqual(bookingForm, getEmptyBookingForm())
  assert.deepEqual(suggestions, [])
  assert.notEqual(bookingForm, getEmptyBookingForm())
})

test('renders the customer landing page by default', () => {
  const html = renderApp()

  assert.match(html, /Phone Repair Home Service/)
  assert.match(html, /Phone repair at home, booked in minutes\./)
  assert.match(html, /Booking Appointment/)
  assert.match(html, /Schedule home repair/)
  assert.match(html, /June 2026/)
  assert.match(html, /Book a Repair/)
  assert.match(html, /Create Customer Account/)
  assert.doesNotMatch(html, /Admin Login/)
  assert.doesNotMatch(html, /Technician Login/)
})

test('renders staff entry page on the phoneRepairAdmin path', () => {
  const html = renderApp({ initialPath: '/phoneRepairAdmin' })

  assert.match(html, /Phone Repair Staff/)
  assert.match(html, /Staff access for repair operations\./)
  assert.match(html, /Continue as Admin/)
  assert.match(html, /Continue as Technician/)
})

test('renders direct staff role login pages from phoneRepairAdmin paths', () => {
  const adminHtml = renderApp({ initialPath: '/phoneRepairAdmin/admin' })
  const technicianHtml = renderApp({ initialPath: '/phoneRepairAdmin/technician' })

  assert.match(adminHtml, /Admin Login/)
  assert.match(technicianHtml, /Technician Login/)
})

test('renders the customer login page', () => {
  const html = renderApp({ initialView: 'login' })

  assert.match(html, /Welcome back, customer\./)
  assert.match(html, /Home Service Login/)
  assert.match(html, /Forgot password\?/)
  assert.match(html, /Create customer account/)
})

test('renders the admin login page from the guide role', () => {
  const html = renderApp({ initialView: 'admin-login' })

  assert.match(html, /Manage bookings and technician assignment\./)
  assert.match(html, /Admin Login/)
  assert.match(html, /Admin Access/)
  assert.match(html, /Repair Requests/)
  assert.match(html, /Reports/)
})

test('renders the technician login page from the guide role', () => {
  const html = renderApp({ initialView: 'technician-login' })

  assert.match(html, /Manage assigned repair jobs\./)
  assert.match(html, /Technician Login/)
  assert.match(html, /Technician Access/)
  assert.match(html, /Assigned Jobs/)
  assert.match(html, /Repair Report/)
})

test('renders the dedicated register page', () => {
  const html = renderApp({ initialView: 'register' })

  assert.match(html, /Create your customer account\./)
  assert.match(html, /Customer Registration/)
  assert.match(html, /First Name/)
  assert.match(html, /Confirm Password/)
})

test('renders the forgot password page', () => {
  const html = renderApp({ initialView: 'forgot' })

  assert.match(html, /Recover your customer account\./)
  assert.match(html, /Forgot Password/)
  assert.match(html, /Send OTP/)
})

test('renders the input OTP reset password page', () => {
  const html = renderApp({ initialView: 'reset-otp' })

  assert.match(html, /Input your reset OTP\./)
  assert.match(html, /Reset Password/)
  assert.match(html, /OTP Code/)
  assert.match(html, /Confirm New Password/)
})

test('renders the registration OTP verification page', () => {
  const html = renderApp({ initialView: 'verify' })

  assert.match(html, /Verify your customer email\./)
  assert.match(html, /Email Verification/)
  assert.match(html, /Verify and Continue/)
})

test('renders the sidebar dashboard when a customer session exists', () => {
  storage.set('hsr.customer.session', JSON.stringify({
    token: 'jwt-token',
    customer: {
      customerId: 'customer-1',
      firstName: 'Ada',
      lastName: 'Lovelace',
    },
  }))

  const html = renderToString(React.createElement(App))
  const text = textContent(html)

  assert.match(html, /Customer/)
  assert.match(html, /Dashboard/)
  assert.match(text, /Welcome, Ada Lovelace\./)
  assert.match(html, /Book Repair/)
  assert.match(html, /My Bookings/)
})

test('renders the customer booking page using the fixed booking layout', () => {
  storage.set('hsr.customer.session', JSON.stringify({
    token: 'jwt-token',
    role: 'CUSTOMER',
    customer: {
      customerId: 'customer-1',
      firstName: 'Ada',
      lastName: 'Lovelace',
      address: 'General Trias, Cavite',
    },
  }))

  const html = renderToString(React.createElement(App, { initialModule: 'book-repair' }))

  assert.match(html, /Create Booking/)
  assert.match(html, /Complete Address/)
  assert.match(html, /Google Maps Pinned Location/)
  assert.match(html, /Pinned Location \/ Google Map Search/)
  assert.match(html, /name="mapSearch"/)
  assert.match(html, /type="hidden"[^>]+name="pinnedLocation"/)
  assert.match(html, /id="deviceBrand"[^>]+required/)
  assert.match(html, /id="deviceModel"[^>]+required/)
  assert.match(html, /id="repairCategory"[^>]+required/)
  assert.match(html, /id="issueDescription"[^>]+required/)
  assert.match(html, /id="preferredDate"[^>]+required/)
  assert.match(html, /id="preferredTime"[^>]+required/)
  assert.match(html, /id="fullAddress"[^>]+required/)
  assert.match(html, /placeholder="Enter house number, street, barangay, city, and province"/)
  assert.match(html, /id="mapSearch"[^>]+required/)
  assert.match(html, /Search Location/)
  assert.match(html, /Map Preview/)
  assert.match(html, /Google Maps customer location pin/)
  assert.match(html, /Submit Booking/)
  assert.match(html, /type="button">Clear Form/)
  assert.doesNotMatch(html, /type="reset">Clear Form/)
  assert.match(html, /https:\/\/www\.google\.com\/maps\?q=General%20Trias%20Cavite%20Philippines&amp;output=embed/)
  assert.doesNotMatch(html, /Upload Photo/)
  assert.doesNotMatch(html, /Upload phone damage photo/)
  assert.doesNotMatch(html, /Latitude/)
  assert.doesNotMatch(html, /Longitude/)
  assert.doesNotMatch(html, /Next: Pin Location/)
  assert.doesNotMatch(html, /Back to Details/)
})

test('renders my bookings with a view action and booking details page', () => {
  const sampleBooking = {
    bookingId: 'booking-1',
    bookingReference: 'BK-20260616214900',
    deviceBrand: 'Vivo',
    deviceModel: 'Vivo Y99',
    repairCategory: 'CHARGING_PORT',
    issueDescription: 'Charging port is loose.',
    fullAddress: 'General Trias, Cavite',
    latitude: '14.321',
    longitude: '120.907',
    preferredDate: '2026-06-16',
    preferredTime: '21:49:00',
    bookingStatus: 'PENDING',
    createdAt: '2026-06-13T10:00:00',
  }
  const laterBooking = {
    ...sampleBooking,
    bookingId: 'booking-2',
    bookingReference: 'BK-20260618090000',
    deviceBrand: 'Samsung',
    deviceModel: 'Galaxy A55',
    repairCategory: 'SCREEN_REPAIR',
    preferredDate: '2026-06-18',
    preferredTime: '09:00:00',
  }

  storage.set('hsr.customer.session', JSON.stringify({
    token: 'jwt-token',
    role: 'CUSTOMER',
    customer: {
      customerId: 'customer-1',
      firstName: 'Ada',
      lastName: 'Lovelace',
    },
  }))

  const listHtml = renderToString(React.createElement(App, {
    initialModule: 'my-bookings',
    initialBookings: [sampleBooking, laterBooking],
  }))

  assert.match(listHtml, /BK-20260616214900/)
  assert.match(listHtml, /BK-20260618090000/)
  assert.match(listHtml, /Charging Port/)
  assert.match(listHtml, /Screen Repair/)
  assert.match(listHtml, /Date and Time/)
  assert.match(listHtml, /2026-06-16 21:49/)
  assert.match(listHtml, /2026-06-18 09:00/)
  assert.match(listHtml, /class="reference-link"/)
  assert.match(listHtml, /aria-label="Edit booking BK-20260616214900"/)
  assert.match(listHtml, /aria-label="Delete booking BK-20260616214900"/)
  assert.ok(listHtml.indexOf('BK-20260618090000') < listHtml.indexOf('BK-20260616214900'))

  storage.set('hsr.customer.session', JSON.stringify({
    token: 'jwt-token',
    role: 'CUSTOMER',
    customer: {
      customerId: 'customer-1',
      firstName: 'Ada',
      lastName: 'Lovelace',
    },
  }))

  const detailHtml = renderToString(React.createElement(App, {
    initialModule: 'booking-details',
    initialBookings: [sampleBooking],
  }))

  assert.match(detailHtml, /Booking Details/)
  assert.match(detailHtml, /Back to My Bookings/)
  assert.match(detailHtml, /Repair Request/)
  assert.match(detailHtml, /Vivo Y99/)
  assert.match(detailHtml, /Charging Port/)
  assert.match(detailHtml, /Charging port is loose\./)
  assert.match(detailHtml, /Schedule and Location/)
  assert.match(detailHtml, /General Trias, Cavite/)
  assert.match(detailHtml, /Pinned Location/)
})

test('renders admin modules after admin session login', () => {
  storage.set('hsr.customer.session', JSON.stringify({
    token: 'jwt-token',
    email: 'admin@example.com',
    role: 'ADMIN',
  }))

  const html = renderToString(React.createElement(App))

  assert.match(html, /Admin/)
  assert.match(html, /Repair Requests/)
  assert.match(html, /Assign Technician/)
  assert.match(html, /Booking Analytics/)
  assert.match(html, /System Overview/)
})

test('renders admin technicians CRUD controls and schedules', () => {
  const technician = {
    technicianId: 'tech-1',
    firstName: 'Adrian',
    lastName: 'Santos',
    contactNumber: '0917-100-0001',
    area: 'General Trias',
    specialization: 'Screen Repair',
    availabilityStatus: 'AVAILABLE',
    availableDays: 'Monday to Friday',
    availableStartTime: '09:00',
    availableEndTime: '17:00',
  }

  storage.set('hsr.customer.session', JSON.stringify({
    token: 'jwt-token',
    email: 'admin@example.com',
    role: 'ADMIN',
  }))

  const html = renderToString(React.createElement(App))
  const techniciansHtml = renderToString(React.createElement(App, {
    initialModule: 'technicians',
    initialTechnicians: [technician],
  }))

  assert.match(html, /Technicians/)
  assert.match(techniciansHtml, /Add Technician/)
  assert.match(techniciansHtml, /Technician List/)
  assert.match(techniciansHtml, /Available Schedule/)
  assert.match(techniciansHtml, /Monday to Friday 09:00-17:00/)
  assert.match(techniciansHtml, /class="reference-link"/)
  assert.match(techniciansHtml, /aria-label="Edit technician Adrian Santos"/)
  assert.match(techniciansHtml, /aria-label="Delete technician Adrian Santos"/)
})

test('renders technician modules after technician session login', () => {
  storage.set('hsr.customer.session', JSON.stringify({
    token: 'jwt-token',
    email: 'tech@example.com',
    role: 'TECHNICIAN',
    technician: {
      firstName: 'Adrian',
    },
  }))

  const html = renderToString(React.createElement(App))

  assert.match(html, /Technician/)
  assert.match(html, /Assigned Jobs/)
  assert.match(html, /Customer Details/)
  assert.match(html, /Route Preview/)
  assert.match(html, /Google Maps customer location pin/)
})

test('renders sidebar customer modules from the guide', () => {
  storage.set('hsr.customer.session', JSON.stringify({
    token: 'jwt-token',
    email: 'ada@example.com',
    customer: {
      customerId: 'customer-1',
      firstName: 'Ada',
      lastName: 'Lovelace',
      contactNumber: '0917-000-0000',
      address: 'General Trias, Cavite',
    },
  }))

  const payment = renderToString(React.createElement(App, { initialModule: 'payment' }))
  const feedback = renderToString(React.createElement(App, { initialModule: 'feedback' }))
  const profile = renderToString(React.createElement(App, { initialModule: 'profile' }))

  assert.match(payment, /Payment Summary/)
  assert.match(payment, /Payment Method/)
  assert.match(feedback, /Rating and Feedback/)
  assert.match(feedback, /Feedback History/)
  assert.match(profile, /Customer Profile/)
  assert.match(profile, /Account Information/)
})
