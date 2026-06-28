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

function tomorrowDateInputValue() {
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  return [
    tomorrow.getFullYear(),
    String(tomorrow.getMonth() + 1).padStart(2, '0'),
    String(tomorrow.getDate()).padStart(2, '0'),
  ].join('-')
}

test('clearBookingFields resets every booking input and location suggestion', () => {
  let bookingForm = {
    deviceBrand: 'Samsung',
    deviceModel: 'Galaxy A55',
    repairCategory: 'CHARGING_PORT',
    issueDescription: 'Charging port is loose.',
    fullAddress: '123 Main Street, Barangay Uno, Cavite',
    mapSearch: '14.321,120.907',
    pinnedLocation: 'https://www.mapbox.com/search?query=14.321%2C120.907',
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
  assert.match(html, /class="landing-logo"[^>]*aria-hidden="true"/)
  assert.match(html, /viewBox="0 0 44 44"/)
  assert.doesNotMatch(html, /FixItFast/)
  assert.doesNotMatch(html, /Professional Phone Repair with Executive Precision/)
  assert.match(html, /Phone repair at home, booked in minutes\./)
  assert.match(html, /Booking Appointment/)
  assert.match(html, /Repair services customers can request/)
  assert.match(html, /Screen Damage/)
  assert.match(html, /How home service works/)
  assert.match(html, /Book a Repair/)
  assert.match(html, /Create Customer Account/)
  assert.doesNotMatch(html, /Admin Login/)
  assert.doesNotMatch(html, /Technician Login/)
})

test('renders staff entry page on the phoneRepairAdmin path', () => {
  const html = renderApp({ initialPath: '/phoneRepairAdmin' })

  assert.match(html, /Phone Repair Staff/)
  assert.match(html, /class="landing-logo"[^>]*aria-hidden="true"/)
  assert.doesNotMatch(html, /<div class="landing-logo">S<\/div>/)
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
  assert.doesNotMatch(html, /Home Service Login/)
  assert.match(html, /Forgot password\?/)
  assert.match(html, /Create customer account/)
})

test('renders login feedback as a modal instead of an inline page message', () => {
  const html = renderApp({
    initialActionModal: {
      type: 'session-expired',
      title: 'Session Expired',
      text: 'Your session expired. Please log in again.',
    },
    initialView: 'login',
  })

  assert.match(html, /role="dialog"/)
  assert.match(html, /action-modal session-expired/)
  assert.match(html, /data-icon="session-expired"/)
  assert.match(html, /Session Expired/)
  assert.match(html, /Your session expired\. Please log in again\./)
  assert.doesNotMatch(html, /status-message/)
})

test('renders the admin login page from the guide role', () => {
  const html = renderApp({ initialView: 'admin-login' })

  assert.match(html, /staff-login-page/)
  assert.doesNotMatch(html, /customer-login-page/)
  assert.match(html, /Manage bookings and technician assignment\./)
  assert.match(html, /Admin Login/)
  assert.match(html, /Admin Access/)
  assert.match(html, /Repair Request/)
  assert.match(html, /Reports/)
  assert.match(html, />Back<\/button>/)
  assert.doesNotMatch(html, /Customer account\?/)
})

test('renders the technician login page from the guide role', () => {
  const html = renderApp({ initialView: 'technician-login' })

  assert.match(html, /staff-login-page/)
  assert.doesNotMatch(html, /customer-login-page/)
  assert.match(html, /Manage assigned repair jobs\./)
  assert.match(html, /Technician Login/)
  assert.match(html, /Technician Access/)
  assert.match(html, /Assigned Jobs/)
  assert.match(html, /Repair Report/)
  assert.match(html, />Back<\/button>/)
  assert.doesNotMatch(html, /Customer account\?/)
})

test('renders the dedicated register page', () => {
  const html = renderApp({ initialView: 'register' })

  assert.match(html, /Create your customer account\./)
  assert.doesNotMatch(html, /auth-logo-image/)
  assert.doesNotMatch(html, /Customer Registration/)
  assert.match(html, /register-card/)
  assert.match(html, /First Name/)
  assert.match(html, /id="contactNumber"[^>]+inputMode="numeric"[^>]+maxLength="11"[^>]+minLength="11"[^>]+pattern="\[0-9\]\{11\}"/)
  assert.match(html, /Confirm Password/)
  assert.match(html, /class="register-submit"[^>]*>Create Account/)
})

test('renders the forgot password page', () => {
  const html = renderApp({ initialView: 'forgot' })

  assert.match(html, /Recover your customer account\./)
  assert.doesNotMatch(html, /Password Recovery/)
  assert.match(html, /forgot-card/)
  assert.match(html, /Forgot Password/)
  assert.match(html, /Send OTP/)
})

test('renders the input OTP reset password page', () => {
  const html = renderApp({ initialView: 'reset-otp' })

  assert.match(html, /Input your reset OTP\./)
  assert.match(html, /Reset Password/)
  assert.match(html, /OTP Code/)
  assert.match(html, /id="otpCode"[^>]+inputMode="numeric"[^>]+maxLength="6"[^>]+minLength="6"[^>]+pattern="\[0-9\]\{6\}"/)
  assert.doesNotMatch(html, /id="email"[^>]+type="email"/)
  assert.match(html, /Confirm New Password/)
  assert.match(html, /uppercase, lowercase, number, and special character/)
})

test('renders the registration OTP verification page', () => {
  const html = renderApp({ initialView: 'verify' })

  assert.match(html, /Verify your customer email\./)
  assert.match(html, /Email Verification/)
  assert.match(html, /verify-card/)
  assert.match(html, /Verify and Continue/)
  assert.match(html, /class="verify-submit"[^>]*>Verify and Continue/)
})

test('renders the customer dashboard when a customer session exists', () => {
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

  assert.match(html, /customer-dashboard-app/)
  assert.match(html, /customer-topbar/)
  assert.match(html, /<div class="customer-avatar">AL<\/div>/)
  assert.match(html, /<strong>Ada Lovelace<\/strong>/)
  assert.doesNotMatch(html, /<span>Customer<\/span>/)
  assert.match(html, /Dashboard/)
  assert.match(text, /Welcome back, Ada\./)
  assert.match(html, /Track your current booking/)
  assert.match(html, /Quick Booking/)
  assert.match(html, /Recent Bookings/)
  assert.match(html, /View all/)
  assert.match(html, /service-phone-icon/)
  assert.match(html, /service-battery-icon/)
  assert.match(html, /service-charging-icon/)
  assert.match(html, /Book New Repair/)
  assert.match(html, /My Bookings/)
  assert.doesNotMatch(html, /customer-stats-row/)
  assert.doesNotMatch(html, /<button class="" type="button">Book Repair<\/button>/)
  assert.doesNotMatch(html, /<button class="" type="button">Profile<\/button>/)
})

test('expired stored sessions return to the public customer landing page', () => {
  storage.set('hsr.customer.session', JSON.stringify({
    token: 'expired-token',
    role: 'CUSTOMER',
    expiresAt: '2000-01-01T00:00:00.000Z',
    customer: {
      customerId: 'customer-1',
      firstName: 'Expired',
      lastName: 'User',
    },
  }))

  const html = renderToString(React.createElement(App))

  assert.match(html, /Phone repair at home, booked in minutes\./)
  assert.match(html, /role="dialog"/)
  assert.match(html, /action-modal session-expired/)
  assert.match(html, /data-icon="session-expired"/)
  assert.match(html, /Session Expired/)
  assert.match(html, /Your session expired\. Please log in again\./)
  assert.doesNotMatch(html, /My Bookings/)
  assert.equal(storage.has('hsr.customer.session'), false)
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
  assert.match(html, /Mapbox Pinned Location/)
  assert.match(html, /Pinned Location \/ Mapbox Search/)
  assert.match(html, /name="mapSearch"/)
  assert.match(html, /type="hidden"[^>]+name="pinnedLocation"/)
  assert.match(html, /id="deviceBrand"[^>]+required/)
  assert.match(html, /<option value="Techno">Techno<\/option>/)
  assert.match(html, /<option value="Infinix">Infinix<\/option>/)
  assert.match(html, /<option value="HONOR">HONOR<\/option>/)
  assert.match(html, /<option value="Huawei">Huawei<\/option>/)
  assert.match(html, /<option value="Realme">Realme<\/option>/)
  assert.match(html, /<option value="Sony">Sony<\/option>/)
  assert.match(html, /<option value="Google Pixel">Google Pixel<\/option>/)
  assert.match(html, /id="deviceModel"[^>]+required/)
  assert.match(html, /id="repairCategory"[^>]+required/)
  assert.match(html, /id="issueDescription"[^>]+required/)
  assert.match(html, /id="preferredDate"[^>]+required/)
  assert.match(html, new RegExp(`id="preferredDate"[^>]+min="${tomorrowDateInputValue()}"`))
  assert.match(html, /id="preferredTime"[^>]+required/)
  assert.match(html, /Payment Method/)
  assert.match(html, /type="radio"[^>]+name="paymentMethod"[^>]+value="CASH"/)
  assert.match(html, /GCash/)
  assert.match(html, /Bank Transfer/)
  assert.match(html, /id="fullAddress"[^>]+required/)
  assert.match(html, /placeholder="Enter Address"/)
  assert.match(html, /id="mapSearch"[^>]+required/)
  assert.match(html, /Search Location/)
  assert.match(html, /Map Preview/)
  assert.match(html, /Mapbox customer location pin/)
  assert.match(html, /Submit Booking/)
  assert.match(html, /type="button">Clear Form/)
  assert.doesNotMatch(html, /type="reset">Clear Form/)
  assert.match(html, /mapbox-(interactive|placeholder)/)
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
    updatedAt: '2026-06-20T08:30:00',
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
    technicianName: 'Maria Reyes',
    bookingStatus: 'APPROVED',
    updatedAt: '2026-06-19T08:30:00',
  }
  const assignedBooking = {
    ...sampleBooking,
    bookingId: 'booking-4',
    bookingReference: 'BK-20260618130000',
    preferredDate: '2026-06-18',
    preferredTime: '13:00:00',
    technicianName: 'Rico Santos',
    bookingStatus: 'ASSIGNED',
    updatedAt: '2026-06-17T08:30:00',
  }
  const onTheWayBooking = {
    ...sampleBooking,
    bookingId: 'booking-3',
    bookingReference: 'BK-20260618110000',
    preferredDate: '2026-06-18',
    preferredTime: '11:00:00',
    technicianName: 'Adrian Santos',
    bookingStatus: 'ON_THE_WAY',
    updatedAt: '2026-06-18T08:30:00',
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
    initialBookings: [sampleBooking, laterBooking, onTheWayBooking, assignedBooking],
  }))

  assert.match(listHtml, /BK-20260616214900/)
  assert.match(listHtml, /BK-20260618090000/)
  assert.match(listHtml, /BK-20260618110000/)
  assert.match(listHtml, /BK-20260618130000/)
  assert.match(listHtml, /On The Way/)
  assert.doesNotMatch(listHtml, /ON_THE_WAY/)
  assert.match(listHtml, /Charging Port/)
  assert.match(listHtml, /Screen Repair/)
  assert.match(listHtml, /<th>Technician<\/th>/)
  assert.match(listHtml, /Rico Santos/)
  assert.match(listHtml, /Adrian Santos/)
  assert.doesNotMatch(listHtml, /Maria Reyes/)
  assert.match(listHtml, /Date and Time/)
  assert.match(listHtml, /Jun 16, 2026 21:49/)
  assert.match(listHtml, /Jun 18, 2026 09:00/)
  assert.match(listHtml, /class="reference-link"/)
  assert.match(listHtml, /aria-label="Edit booking BK-20260616214900"/)
  assert.match(listHtml, /aria-label="Delete booking BK-20260616214900"/)
  assert.doesNotMatch(listHtml, /aria-label="Edit booking BK-20260618090000"/)
  assert.doesNotMatch(listHtml, /aria-label="Delete booking BK-20260618090000"/)
  assert.ok(listHtml.indexOf('BK-20260616214900') < listHtml.indexOf('BK-20260618090000'))
  assert.ok(listHtml.indexOf('BK-20260618090000') < listHtml.indexOf('BK-20260618110000'))
  assert.ok(listHtml.indexOf('BK-20260618110000') < listHtml.indexOf('BK-20260618130000'))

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
  assert.match(detailHtml, /Payment Method/)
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
  const assignTechnicianHtml = renderToString(React.createElement(App, {
    initialModule: 'assign-technician',
  }))

  assert.match(html, /Admin/)
  assert.match(html, /Repair Request/)
  assert.match(html, /Assign Technician/)
  assert.match(html, /Booking Analytics/)
  assert.match(html, /System Overview/)
  assert.match(html, /admin-stats-grid/)
  assert.match(html, /admin-dashboard-grid/)
  assert.match(assignTechnicianHtml, /No approved request available/)
})

test('renders pending repair requests for admin users', () => {
  storage.set('hsr.customer.session', JSON.stringify({
    token: 'jwt-token',
    email: 'admin@example.com',
    role: 'ADMIN',
  }))

  const html = renderToString(React.createElement(App, {
    initialModule: 'repair-requests',
    initialBookings: [
      {
        bookingId: 'booking-1',
        bookingReference: 'BK-20260618090000',
        customerName: 'Ada Lovelace',
        customerContactNumber: '09170000000',
        deviceBrand: 'Samsung',
        deviceModel: 'Galaxy A55',
        repairCategory: 'SCREEN_REPAIR',
        fullAddress: 'General Trias, Cavite',
        preferredDate: '2026-06-18',
        preferredTime: '09:00:00',
        bookingStatus: 'PENDING',
      },
      {
        bookingId: 'booking-2',
        bookingReference: 'BK-20260617100000',
        customerName: 'Grace Hopper',
        deviceBrand: 'iPhone',
        deviceModel: '15',
        repairCategory: 'BATTERY_REPLACEMENT',
        preferredDate: '2026-06-17',
        preferredTime: '10:00:00',
        bookingStatus: 'ON_THE_WAY',
      },
    ],
  }))
  const text = textContent(html)

  assert.match(html, /Request Management/)
  assert.match(html, /admin-request-filters/)
  assert.match(html, /Status/)
  assert.match(html, /Repair Type/)
  assert.match(html, /Payment/)
  assert.match(html, /Contact/)
  assert.match(html, /Address/)
  assert.match(html, /Action/)
  assert.match(text, /2 shown/)
  assert.match(html, /BK-20260618090000/)
  assert.match(html, /BK-20260617100000/)
  assert.match(html, /class="reference-link"/)
  assert.match(html, /Ada Lovelace/)
  assert.match(html, /09170000000/)
  assert.match(html, /Samsung Galaxy A55/)
  assert.match(html, /Screen Repair/)
  assert.match(html, /Jun 18, 2026 09:00/)
  assert.match(html, /Approve request/)
  assert.match(html, /Cancel request/)
  assert.match(html, /Reject/)
  assert.match(html, /Grace Hopper/)
  assert.match(html, /On The Way/)

  const confirmationHtml = renderToString(React.createElement(App, {
    initialModule: 'repair-requests',
    initialConfirmationModal: {
      bookingStatus: 'CANCELLED',
      request: {
        bookingId: 'booking-1',
        bookingReference: 'BK-20260618090000',
      },
      title: 'Are you sure to cancel this request?',
      text: 'BK-20260618090000 will be marked as Cancelled.',
    },
    initialBookings: [
      {
        bookingId: 'booking-1',
        bookingReference: 'BK-20260618090000',
        bookingStatus: 'PENDING',
      },
    ],
  }))

  assert.match(confirmationHtml, /Are you sure to cancel this request\?/)
  assert.match(confirmationHtml, /BK-20260618090000 will be marked as Cancelled\./)
  assert.match(confirmationHtml, />No<\/button>/)
  assert.match(confirmationHtml, />Yes<\/button>/)

  const detailHtml = renderToString(React.createElement(App, {
    initialModule: 'repair-request-details',
    initialBookings: [
      {
        bookingId: 'booking-1',
        bookingReference: 'BK-20260618090000',
        customerName: 'Ada Lovelace',
        customerContactNumber: '09170000000',
        deviceBrand: 'Samsung',
        deviceModel: 'Galaxy A55',
        repairCategory: 'SCREEN_REPAIR',
        issueDescription: 'Screen has black lines.',
        fullAddress: 'General Trias, Cavite',
        preferredDate: '2026-06-18',
        preferredTime: '09:00:00',
        bookingStatus: 'ON_THE_WAY',
        createdAt: '2026-06-13T10:00:00',
      },
    ],
  }))

  assert.match(detailHtml, /Repair Request Details/)
  assert.match(detailHtml, /Back to Repair Request/)
  assert.match(detailHtml, /Customer Information/)
  assert.match(detailHtml, /Ada Lovelace/)
  assert.match(detailHtml, /09170000000/)
  assert.match(detailHtml, /On The Way/)
  assert.match(detailHtml, /class="admin-request-status progress"/)
  assert.match(detailHtml, /Screen has black lines\./)
  assert.match(detailHtml, /Pinned Location/)
  assert.match(detailHtml, /Google Maps customer location pin/)
  assert.match(detailHtml, /https:\/\/www\.google\.com\/maps\?q=General%20Trias%2C%20Cavite&amp;output=embed/)
})

test('renders assign technician form with approved requests and available technicians', () => {
  storage.set('hsr.customer.session', JSON.stringify({
    token: 'jwt-token',
    email: 'admin@example.com',
    role: 'ADMIN',
  }))

  const html = renderToString(React.createElement(App, {
    initialModule: 'assign-technician',
    initialBookings: [
      {
        bookingId: 'booking-1',
        bookingReference: 'BK-20260618090000',
        customerName: 'Ada Lovelace',
        deviceBrand: 'Samsung',
        deviceModel: 'Galaxy A55',
        repairCategory: 'SCREEN_REPAIR',
        fullAddress: 'General Trias, Cavite',
        preferredDate: '2026-06-18',
        preferredTime: '09:00:00',
        bookingStatus: 'APPROVED',
      },
    ],
    initialTechnicians: [
      {
        technicianId: 'tech-1',
        firstName: 'Adrian',
        lastName: 'Santos',
        area: 'General Trias',
        availableDays: 'Monday to Friday',
        availableStartTime: '09:00',
        availableEndTime: '17:00',
      },
      {
        technicianId: 'tech-2',
        firstName: 'Rico',
        lastName: 'Reyes',
        area: 'General Trias',
        availableDays: 'Sunday',
        availableStartTime: '09:00',
        availableEndTime: '17:00',
      },
    ],
  }))
  const text = textContent(html)

  assert.match(html, /Assign an available technician to a pending repair request\./)
  assert.match(html, /Booking Reference/)
  assert.match(text, /BK-20260618090000/)
  assert.doesNotMatch(text, /BK-20260618090000 - Ada Lovelace - Screen Repair/)
  assert.match(html, /Available Technician/)
  assert.match(text, /Adrian Santos/)
  assert.doesNotMatch(text, /Adrian Santos - General Trias - Monday to Friday 09:00-17:00/)
  assert.doesNotMatch(text, /Rico Reyes/)
  assert.match(html, /Assigned Schedule/)
  assert.match(html, /value="2026-06-18T09:00"/)
  assert.match(html, /Repair Fee/)
  assert.match(html, /placeholder="Enter Repair Fee"/)
  assert.match(html, /Admin Notes/)
  assert.match(html, /Request Preview/)
  assert.match(html, /Customer Location/)
  assert.match(html, /Google Maps customer location pin/)
})

test('renders admin repair request edit page with limited editable fields', () => {
  storage.set('hsr.customer.session', JSON.stringify({
    token: 'jwt-token',
    email: 'admin@example.com',
    role: 'ADMIN',
  }))

  const html = renderToString(React.createElement(App, {
    initialModule: 'repair-request-edit',
    initialBookings: [
      {
        bookingId: 'booking-1',
        bookingReference: 'BK-20260618090000',
        customerName: 'Ada Lovelace',
        customerContactNumber: '09171234567',
        deviceBrand: 'Samsung',
        deviceModel: 'Galaxy A55',
        repairCategory: 'SCREEN_REPAIR',
        issueDescription: 'Screen has black lines.',
        fullAddress: 'General Trias, Cavite',
        preferredDate: '2026-06-18',
        preferredTime: '09:00:00',
        paymentMethod: 'CASH',
        repairFee: 1500,
        bookingStatus: 'ASSIGNED',
      },
    ],
  }))

  assert.match(html, /Edit Repair Request/)
  assert.match(html, /Only repair fee, payment method, payment status, repair issue, and status can be edited\./)
  assert.match(html, /id="bookingReference"[^>]+disabled=""[^>]+name="bookingReference"/)
  assert.match(html, /id="deviceBrand"[^>]+disabled=""[^>]+name="deviceBrand"/)
  assert.match(html, /id="adminEditIssueDescription"[^>]+disabled/)
  assert.match(html, /name="repairCategory"/)
  assert.match(html, /name="repairFee"/)
  assert.match(html, /name="paymentMethod"/)
  assert.match(html, /name="paymentStatus"/)
  assert.match(html, /name="bookingStatus"/)
  assert.match(html, /Save Changes/)
})

test('renders admin technicians CRUD controls and schedules', () => {
  const technician = {
    technicianId: 'tech-1',
    firstName: 'Adrian',
    lastName: 'Santos',
    profilePhoto: 'data:image/png;base64,abc123',
    contactNumber: '0917-100-0001',
    area: 'General Trias',
    specialization: 'Screen Repair',
    availabilityStatus: 'AVAILABLE',
    availableDays: 'Monday to Friday',
    availableStartTime: '09:00',
    availableEndTime: '17:00',
  }
  const splitScheduleTechnician = {
    technicianId: 'tech-2',
    firstName: 'Bea',
    lastName: 'Reyes',
    contactNumber: '0917-100-0002',
    area: 'Dasmarinas',
    specialization: 'Battery Repair',
    availabilityStatus: 'AVAILABLE',
    availableDays: 'Monday, Tuesday',
    availableStartTime: '08:00',
    availableEndTime: '12:00',
    availableHours: {
      Monday: { startTime: '08:00', endTime: '12:00' },
      Tuesday: { startTime: '13:00', endTime: '18:00' },
    },
  }

  storage.set('hsr.customer.session', JSON.stringify({
    token: 'jwt-token',
    email: 'admin@example.com',
    role: 'ADMIN',
  }))

  const html = renderToString(React.createElement(App))
  const techniciansHtml = renderToString(React.createElement(App, {
    initialModule: 'technicians',
    initialTechnicians: [technician, splitScheduleTechnician],
  }))
  const addTechnicianHtml = renderToString(React.createElement(App, {
    initialModule: 'technicians',
    initialTechnicianMode: 'add',
    initialTechnicians: [technician, splitScheduleTechnician],
  }))
  const viewTechnicianHtml = renderToString(React.createElement(App, {
    initialModule: 'technicians',
    initialTechnicianMode: 'view',
    initialTechnicians: [technician],
  }))
  const reportsHtml = renderToString(React.createElement(App, {
    initialModule: 'reports',
  }))

  assert.match(html, /Technicians/)
  assert.match(techniciansHtml, /Add Technician/)
  assert.match(techniciansHtml, /Search Technician/)
  assert.match(techniciansHtml, /Enter Search Technician/)
  assert.match(techniciansHtml, /Technician List/)
  assert.match(techniciansHtml, /Available Schedule/)
  assert.doesNotMatch(techniciansHtml, /<th>Specialization<\/th>/)
  assert.doesNotMatch(techniciansHtml, /Screen Repair/)
  assert.doesNotMatch(techniciansHtml, /Battery Repair/)
  assert.match(techniciansHtml, /Monday to Friday 09:00-17:00/)
  assert.match(techniciansHtml, /Monday 08:00-12:00, Tuesday 13:00-18:00/)
  assert.match(techniciansHtml, /class="reference-link"/)
  assert.match(techniciansHtml, /aria-label="Edit technician Adrian Santos"/)
  assert.match(techniciansHtml, /aria-label="Delete technician Adrian Santos"/)
  assert.match(addTechnicianHtml, /Complete technician profile and availability details\./)
  assert.match(addTechnicianHtml, /Back to Technicians/)
  assert.match(addTechnicianHtml, /type="email"/)
  assert.doesNotMatch(addTechnicianHtml, /Temporary password/)
  assert.doesNotMatch(addTechnicianHtml, /name="password"/)
  assert.match(addTechnicianHtml, /Technician Picture/)
  assert.match(addTechnicianHtml, /type="file"[^>]+accept="image\/\*"/)
  assert.match(addTechnicianHtml, />Save<\/button>/)
  assert.doesNotMatch(addTechnicianHtml, /Save Technician/)
  assert.doesNotMatch(addTechnicianHtml, /Technician List/)
  assert.doesNotMatch(addTechnicianHtml, /Search Technician/)
  assert.match(viewTechnicianHtml, /Technician Details/)
  assert.match(viewTechnicianHtml, /src="data:image\/png;base64,abc123"/)
  assert.match(viewTechnicianHtml, /alt="Adrian Santos profile"/)
  assert.match(reportsHtml, /Repair Completion Reports/)
  assert.doesNotMatch(reportsHtml, /Report Analytics/)
})

test('renders technician modules after technician session login', () => {
  storage.set('hsr.customer.session', JSON.stringify({
    token: 'jwt-token',
    email: 'tech@example.com',
    role: 'TECHNICIAN',
    technician: {
      technicianId: 'tech-1',
      firstName: 'Adrian',
      lastName: 'Santos',
    },
  }))

  const assignedBooking = {
    bookingId: 'booking-1',
    bookingReference: 'BK-20260618090000',
    customerId: 'customer-1',
    customerName: 'Ada Lovelace',
    customerContactNumber: '09170000000',
    deviceBrand: 'Samsung',
    deviceModel: 'Galaxy A55',
    repairCategory: 'SCREEN_REPAIR',
    issueDescription: 'Screen has black lines.',
    fullAddress: 'General Trias, Cavite',
    latitude: '14.3214',
    longitude: '120.9073',
    preferredDate: '2026-06-18',
    preferredTime: '09:00:00',
    assignedSchedule: '2026-06-18T09:00:00',
    paymentMethod: 'CASH',
    bookingStatus: 'ASSIGNED',
  }
  const completedBooking = {
    ...assignedBooking,
    bookingId: 'booking-2',
    bookingReference: 'BK-20260618110000',
    customerId: 'customer-2',
    customerName: 'Grace Hopper',
    bookingStatus: 'COMPLETED',
  }
  const onTheWayBooking = {
    ...assignedBooking,
    bookingId: 'booking-3',
    bookingReference: 'BK-20260618130000',
    customerId: 'customer-3',
    customerName: 'Lin Santos',
    bookingStatus: 'ON_THE_WAY',
  }

  const html = renderToString(React.createElement(App, {
    initialBookings: [assignedBooking, completedBooking, onTheWayBooking],
  }))
  const assignedJobsHtml = renderToString(React.createElement(App, {
    initialBookings: [assignedBooking, completedBooking, onTheWayBooking],
    initialModule: 'assigned-jobs',
  }))
  const customerDetailsHtml = renderToString(React.createElement(App, {
    initialBookings: [assignedBooking],
    initialModule: 'customer-details',
  }))
  const reportHtml = renderToString(React.createElement(App, {
    initialBookings: [assignedBooking],
    initialModule: 'repair-report',
  }))
  const statusHtml = renderToString(React.createElement(App, {
    initialBookings: [assignedBooking],
    initialModule: 'status',
  }))
  const onTheWayStatusHtml = renderToString(React.createElement(App, {
    initialBookings: [onTheWayBooking],
    initialModule: 'status',
  }))

  assert.match(html, /Technician/)
  assert.match(html, /Assigned Jobs/)
  assert.doesNotMatch(html, />Customer Details<\/button>/)
  assert.match(html, /Route Preview/)
  assert.match(html, /Google Maps customer location pin/)
  assert.match(html, /Ada Lovelace/)
  assert.match(assignedJobsHtml, /BK-20260618090000/)
  assert.match(assignedJobsHtml, /BK-20260618130000/)
  assert.match(assignedJobsHtml, /On The Way/)
  assert.doesNotMatch(assignedJobsHtml, /BK-20260618110000/)
  assert.match(assignedJobsHtml, /General Trias, Cavite/)
  assert.match(assignedJobsHtml, /Customer Name/)
  assert.match(assignedJobsHtml, /Ada Lovelace/)
  assert.doesNotMatch(assignedJobsHtml, /customer-1/)
  assert.match(assignedJobsHtml, /class="reference-link"/)
  assert.match(customerDetailsHtml, /Customer Details/)
  assert.match(customerDetailsHtml, /09170000000/)
  assert.match(customerDetailsHtml, /Device and Repair Issue/)
  assert.doesNotMatch(customerDetailsHtml, /Uploaded Photo/)
  assert.match(reportHtml, /Repair Report Form/)
  assert.match(reportHtml, /Parts Replaced/)
  assert.match(reportHtml, /Submit Report/)
  assert.match(statusHtml, /Going to Customer House/)
  assert.match(statusHtml, /disabled=""[^>]*>\s*Mark as Completed/)
  assert.match(onTheWayStatusHtml, /Mark as Completed/)
  assert.doesNotMatch(onTheWayStatusHtml, /disabled=""[^>]*>\s*Mark as Completed/)
  assert.match(statusHtml, /Technician is going to the customer house\./)
})

test('renders forced technician password change modal on the technician login page', () => {
  storage.set('hsr.customer.session', JSON.stringify({
    token: 'jwt-token',
    email: 'tech@example.com',
    role: 'TECHNICIAN',
    forcePasswordChange: true,
    technician: {
      technicianId: 'tech-1',
      firstName: 'Adrian',
      lastName: 'Santos',
    },
  }))

  const html = renderToString(React.createElement(App))

  assert.match(html, /staff-login-page/)
  assert.match(html, /Technician Login/)
  assert.doesNotMatch(html, /Route Preview/)
  assert.doesNotMatch(html, /No assigned job yet/)
  assert.match(html, /Change Temporary Password/)
  assert.match(html, /Create a new password before continuing to your technician dashboard\./)
  assert.match(html, /New Password/)
  assert.match(html, /Confirm Password/)
  assert.match(html, /Save Password/)
  assert.doesNotMatch(html, /aria-label="Close modal"/)
})

test('renders technician dashboard when login response has no technician profile', () => {
  storage.set('hsr.customer.session', JSON.stringify({
    token: 'jwt-token',
    email: 'tech@example.com',
    role: 'TECHNICIAN',
  }))

  const html = renderToString(React.createElement(App))

  assert.match(html, /Technician/)
  assert.match(html, /Signed in as tech@example.com/)
  assert.match(html, /No assigned job yet/)
})

test('renders sidebar customer modules from the guide', () => {
  storage.set('hsr.customer.session', JSON.stringify({
    token: 'jwt-token',
    email: 'ada@example.com',
    customer: {
      customerId: 'customer-1',
      firstName: 'Ada',
      lastName: 'Lovelace',
      contactNumber: '09170000000',
      address: 'General Trias, Cavite',
    },
  }))
  const completedBooking = {
    bookingId: 'booking-1',
    bookingReference: 'BK-20260618090000',
    repairCategory: 'SCREEN_REPAIR',
    technicianName: 'Adrian Santos',
    bookingStatus: 'COMPLETED',
  }

  const booking = renderToString(React.createElement(App, { initialModule: 'book-repair' }))
  const feedback = renderToString(React.createElement(App, { initialModule: 'feedback', initialBookings: [completedBooking] }))
  const profile = renderToString(React.createElement(App, { initialModule: 'profile' }))

  assert.match(booking, /Payment Method/)
  assert.doesNotMatch(booking, />Payment<\/button>/)
  assert.match(feedback, /Rating and Feedback/)
  assert.match(feedback, /Completed Booking/)
  assert.match(textContent(feedback), /BK-20260618090000 - Screen Repair/)
  assert.match(feedback, /role="radiogroup"/)
  assert.match(feedback, /aria-label="5 stars"/)
  assert.doesNotMatch(feedback, /id="feedbackRating"/)
  assert.match(feedback, /Submit Feedback/)
  assert.match(feedback, /Feedback History/)
  assert.match(feedback, /No feedback submitted yet/)
  assert.match(profile, /Customer Profile/)
  assert.match(profile, /Account Information/)
  assert.match(profile, /First Name/)
  assert.match(profile, /Last Name/)
  assert.match(profile, /09170000000/)
  assert.match(profile, /Save Profile/)
})

test('renders feedback load errors inline without opening an error modal', () => {
  storage.set('hsr.customer.session', JSON.stringify({
    token: 'jwt-token',
    email: 'ada@example.com',
    customer: {
      customerId: 'customer-1',
      firstName: 'Ada',
      lastName: 'Lovelace',
      contactNumber: '09170000000',
      address: 'General Trias, Cavite',
    },
  }))

  const html = renderToString(React.createElement(App, {
    initialFeedbackLoadError: 'Unable to load feedback history.',
    initialModule: 'feedback',
  }))

  assert.match(html, /Unable to load feedback history\./)
  assert.match(html, /class="inline-error"/)
  assert.doesNotMatch(html, /action-modal error/)
})
