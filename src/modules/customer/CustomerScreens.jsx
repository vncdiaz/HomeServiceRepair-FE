import React, { useEffect, useRef, useState } from 'react'
import { ContactNumberField, DetailRow, EditIcon, Field, PageHeader, TrashIcon } from '../shared/SharedUi'
import {
  compareBookingsByUpdatedDate,
  formatDateTime,
  formatPreferredSchedule,
  formatServiceName,
  getCustomerBookingTechnicianName,
  getGoogleMapsEmbedUrl,
  getGoogleMapsSearchUrl,
  getMapboxLocation,
  getMapboxSearchUrl,
  getTomorrowDateInputValue,
  isPendingBooking,
  mapboxAccessToken,
  statusClass,
} from '../../stores/customerBookingStore'

const halfHourTimeOptions = Array.from({ length: 48 }, (_, index) => {
  const hour = String(Math.floor(index / 2)).padStart(2, '0')
  const minute = index % 2 === 0 ? '00' : '30'
  return `${hour}:${minute}`
})

function formatDashboardDate(value) {
  if (!value) return 'No date set'

  const date = new Date(`${value}T00:00:00`)
  if (Number.isNaN(date.getTime())) return value

  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function formatDashboardShortDate(value) {
  if (!value) return 'Pending'

  const date = new Date(`${value}T00:00:00`)
  if (Number.isNaN(date.getTime())) return value

  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
  })
}

function getDashboardMonth(value) {
  if (!value) return 'Next available'

  const date = new Date(`${value}T00:00:00`)
  if (Number.isNaN(date.getTime())) return 'Next available'

  return date.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  })
}

function getDashboardDay(value) {
  if (!value) return null

  const date = new Date(`${value}T00:00:00`)
  if (Number.isNaN(date.getTime())) return null

  return date.getDate()
}

function getBookingTimeline(status) {
  const normalizedStatus = String(status || 'PENDING').toUpperCase()
  const rankByStatus = {
    PENDING: 1,
    APPROVED: 2,
    ASSIGNED: 3,
    ON_THE_WAY: 4,
    IN_PROGRESS: 4,
    COMPLETED: 5,
  }
  const currentRank = rankByStatus[normalizedStatus] || 1

  return [
    {
      rank: 1,
      title: 'Request Submitted',
      text: 'Your booking request has been received.',
    },
    {
      rank: 2,
      title: 'Schedule Confirmed',
      text: 'Your preferred schedule is being reviewed and confirmed.',
    },
    {
      rank: 3,
      title: 'Technician Assignment',
      text: 'We assign the nearest available technician for your repair.',
    },
    {
      rank: 4,
      title: 'Home Repair Visit',
      text: 'The technician performs the phone repair at your address.',
    },
  ].map((step) => ({
    ...step,
    state: currentRank > step.rank ? 'done' : currentRank === step.rank ? 'active-step' : '',
  }))
}

function ViewIcon() {
  return (
    <svg aria-hidden="true" className="view-icon" fill="none" focusable="false" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24">
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  )
}

function getBookingTechnicianPhoto(booking) {
  return booking?.technicianProfilePhoto
    || booking?.technicianPhoto
    || booking?.technicianImage
    || booking?.profilePhoto
    || booking?.assignedTechnician?.profilePhoto
    || booking?.assignedTechnician?.technicianProfilePhoto
    || booking?.technician?.profilePhoto
    || booking?.technician?.technicianProfilePhoto
    || booking?.technician?.photo
    || ''
}

function getBookingTechnicianInitials(booking) {
  const technicianName = getCustomerBookingTechnicianName(booking)

  if (technicianName === 'Pending') return 'T'

  return String(technicianName)
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'T'
}

function CustomerBookingTechnician({ booking, size = 'compact' }) {
  const technicianName = getCustomerBookingTechnicianName(booking)
  const technicianPhoto = getBookingTechnicianPhoto(booking)
  const hasTechnician = technicianName !== 'Pending'

  return (
    <div className={`customer-booking-technician ${size === 'large' ? 'large' : ''} ${hasTechnician ? '' : 'pending'}`}>
      {hasTechnician && technicianPhoto ? (
        <span className="customer-booking-technician-photo">
          <img src={technicianPhoto} alt={`${technicianName} profile`} />
        </span>
      ) : hasTechnician ? (
        <span className="customer-booking-technician-initials">{getBookingTechnicianInitials(booking)}</span>
      ) : null}
      <span>{technicianName}</span>
    </div>
  )
}

export function CustomerDashboard({ customer, customerName, bookings, onNavigate, onStartRequest }) {
  const [quickBooking, setQuickBooking] = useState({
    repairCategory: 'SCREEN_REPAIR',
    preferredDate: '',
    preferredTime: '',
  })
  const sortedBookings = [...bookings].sort(compareBookingsByUpdatedDate)
  const currentBooking = sortedBookings.find((booking) => booking.bookingStatus !== 'COMPLETED') || sortedBookings[0]
  const timelineSteps = getBookingTimeline(currentBooking?.bookingStatus)
  const selectedDay = getDashboardDay(currentBooking?.preferredDate)
  const calendarDays = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21]
  const customerFirstName = String(customerName || 'Customer').split(/\s+/)[0] || 'Customer'
  const currentService = currentBooking ? formatServiceName(currentBooking.repairCategory) : 'No active repair'
  const currentTechnician = currentBooking ? getCustomerBookingTechnicianName(currentBooking) : 'Assigned after confirmation'
  const updateQuickBooking = (event) => {
    const { name, value } = event.target
    setQuickBooking((current) => ({
      ...current,
      [name]: value,
    }))
  }

  return (
    <div className="customer-dashboard-shell">
      <section className="customer-hero-panel">
        <div className="customer-hero-copy">
          <h1>Welcome back, {customerFirstName}.</h1>
          <p>
            Book a trusted phone technician, track your repair appointment,
            and manage your service requests from home.
          </p>
          <div className="customer-hero-actions">
            <button className="customer-primary-btn" type="button" onClick={() => onNavigate('book-repair')}>
              Book New Repair
            </button>
            <button className="customer-secondary-btn" type="button" onClick={() => onNavigate('my-bookings')}>
              View Booking History
            </button>
          </div>
        </div>

        <div className="customer-status-phone" aria-label="Upcoming booking summary">
          <div className="customer-phone-header">
            <span>{currentBooking ? 'Upcoming Repair' : 'Ready to Book'}</span>
            <div className="customer-phone-icon" />
          </div>
          <h2>{currentService}</h2>
          <div className="customer-mini-calendar">
            <div className="customer-calendar-head">
              <strong>{getDashboardMonth(currentBooking?.preferredDate)}</strong>
              <span>{currentBooking ? formatServiceName(currentBooking.bookingStatus) : 'Available'}</span>
            </div>
            <div className="customer-days labels">
              <span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span><span>S</span>
            </div>
            <div className="customer-days">
              {calendarDays.map((day) => (
                <span className={day === selectedDay ? 'selected' : day === 18 || day === 20 ? 'soft' : ''} key={day}>
                  {day}
                </span>
              ))}
            </div>
          </div>
          <div className="customer-phone-detail full">
            <small>Technician</small>
            <strong>{currentTechnician}</strong>
          </div>
          <div className="customer-phone-grid">
            <div className="customer-phone-detail">
              <small>Date</small>
              <strong>{formatDashboardDate(currentBooking?.preferredDate)}</strong>
            </div>
            <div className="customer-phone-detail">
              <small>Time</small>
              <strong>{currentBooking?.preferredTime || 'Pending'}</strong>
            </div>
          </div>
          <div className="customer-phone-detail full">
            <small>Home Address</small>
            <strong>{currentBooking?.fullAddress || customer?.address || 'Set address when booking'}</strong>
          </div>
        </div>
      </section>

      <section className="customer-content-grid">
        <article className="customer-panel customer-booking-panel">
          <div className="customer-panel-title">
            <div>
              <span className="customer-eyebrow">Repair Status</span>
              <h2>Track your current booking</h2>
            </div>
            <button className="customer-ghost-btn" type="button" onClick={() => onNavigate('my-bookings')}>
              Details
            </button>
          </div>

          <div className="customer-timeline">
            {timelineSteps.map((step) => (
              <div className={`customer-step ${step.state}`} key={step.title}>
                <span />
                <div>
                  <strong>{step.title}</strong>
                  <small>{step.text}</small>
                </div>
              </div>
            ))}
          </div>
        </article>

        <article className="customer-panel customer-quick-booking">
          <div className="customer-panel-title compact">
            <div>
              <span className="customer-eyebrow">Quick Booking</span>
              <h2>Start a request</h2>
            </div>
          </div>
          <div className="customer-quick-form" aria-label="Quick booking preview">
            <label>
              Repair Type
              <select name="repairCategory" value={quickBooking.repairCategory} onChange={updateQuickBooking}>
                <option value="SCREEN_REPAIR">Screen Damage</option>
                <option value="BATTERY_REPLACEMENT">Battery Issue</option>
                <option value="CHARGING_PORT">Charging Problem</option>
                <option value="WATER_DAMAGE">Water Damage</option>
                <option value="SOFTWARE_ISSUE">Software Support</option>
              </select>
            </label>
            <label>
              Preferred Date
              <input
                name="preferredDate"
                type="date"
                value={quickBooking.preferredDate}
                onChange={updateQuickBooking}
              />
            </label>
            <label>
              Preferred Time
              <select
                name="preferredTime"
                value={quickBooking.preferredTime}
                onChange={updateQuickBooking}
              >
                <option value="">Select time</option>
                {halfHourTimeOptions.map((time) => (
                  <option key={time} value={time}>{time}</option>
                ))}
              </select>
            </label>
            <button
              className="customer-primary-btn full"
              type="button"
              onClick={() => onStartRequest(quickBooking)}
            >
              Continue Booking
            </button>
          </div>
        </article>

        <article className="customer-panel customer-service-panel">
          <div className="customer-panel-title">
            <div>
              <span className="customer-eyebrow">Services</span>
              <h2>Choose repair support</h2>
            </div>
            <button className="customer-ghost-btn" type="button" onClick={() => onNavigate('book-repair')}>
              View all
            </button>
          </div>
          <div className="customer-service-list">
            <div className="customer-service-item">
              <div className="customer-service-icon" aria-hidden="true">
                <span className="service-phone-icon" />
              </div>
              <div>
                <strong>Screen Damage</strong>
                <small>Cracked screen and display replacement.</small>
              </div>
            </div>
            <div className="customer-service-item">
              <div className="customer-service-icon" aria-hidden="true">
                <span className="service-battery-icon" />
              </div>
              <div>
                <strong>Battery Issue</strong>
                <small>Fast drain, swollen battery, or no power.</small>
              </div>
            </div>
            <div className="customer-service-item">
              <div className="customer-service-icon" aria-hidden="true">
                <span className="service-charging-icon" />
              </div>
              <div>
                <strong>Charging Problem</strong>
                <small>Charging port and cable detection issues.</small>
              </div>
            </div>
          </div>
        </article>

        <article className="customer-panel customer-history-panel">
          <div className="customer-panel-title">
            <div>
              <span className="customer-eyebrow">Recent Bookings</span>
              <h2>Service history</h2>
            </div>
            <button className="customer-ghost-btn" type="button" onClick={() => onNavigate('my-bookings')}>
              See all
            </button>
          </div>
          <div className="customer-table-card">
            <div className="customer-table-row table-head">
              <span>Repair</span>
              <span>Date</span>
              <span>Status</span>
            </div>
            {sortedBookings.slice(0, 3).map((booking) => (
              <div className="customer-table-row" key={booking.bookingId || booking.bookingReference}>
                <span>{formatServiceName(booking.repairCategory)}</span>
                <span>{formatDashboardShortDate(booking.preferredDate)}</span>
                <span className={`customer-pill ${statusClass(booking.bookingStatus)}`}>
                  {formatServiceName(booking.bookingStatus)}
                </span>
              </div>
            ))}
            {sortedBookings.length === 0 && (
              <div className="customer-table-row empty">
                <span>No bookings yet</span>
                <span>Start now</span>
                <span className="customer-pill pending">New</span>
              </div>
            )}
          </div>
        </article>
      </section>
    </div>
  )
}
export function BookRepairPage({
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
                placeholder="Enter Device Model"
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
              placeholder="Enter Issue Description"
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
              <select id="preferredTime" name="preferredTime" value={bookingForm.preferredTime} onChange={onChange} required>
                <option value="">Select time</option>
                {halfHourTimeOptions.map((time) => (
                  <option key={time} value={time}>{time}</option>
                ))}
              </select>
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
                  placeholder="Enter Address"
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
                placeholder="Enter Pinned Location"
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
export function MapboxMapPreview({ title, bookingForm, customer, onPinLocation, useAddressFallback = true }) {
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
export function GoogleMapPreview({ title, bookingForm, customer, useAddressFallback = true }) {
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
export function InteractiveMapboxMap({ location, onPinLocation }) {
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
export function MyBookingsPage({ bookings, onDeleteBooking, onEditBooking, onViewBooking }) {
  const bookingsPerPage = 5
  const [bookingsPage, setBookingsPage] = useState(1)
  const sortedBookings = [...bookings].sort(compareBookingsByUpdatedDate)
  const totalBookingPages = Math.max(1, Math.ceil(sortedBookings.length / bookingsPerPage))
  const currentBookingPage = Math.min(bookingsPage, totalBookingPages)
  const pageStart = (currentBookingPage - 1) * bookingsPerPage
  const visibleBookings = sortedBookings.slice(pageStart, pageStart + bookingsPerPage)

  useEffect(() => {
    setBookingsPage((current) => Math.min(current, totalBookingPages))
  }, [totalBookingPages])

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
            ) : visibleBookings.map((booking) => {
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
                  <td><CustomerBookingTechnician booking={booking} /></td>
                  <td><span className={`badge ${statusClass(booking.bookingStatus)}`}>{formatServiceName(booking.bookingStatus)}</span></td>
                  <td className="table-actions">
                    <div className="table-actions-inner">
                      <button
                        aria-label={`View booking ${booking.bookingReference}`}
                        className="icon-action"
                        title="View booking"
                        type="button"
                        onClick={() => onViewBooking(booking)}
                      >
                        <ViewIcon />
                      </button>
                      {canModify && (
                        <>
                          <button
                            aria-label={`Edit booking ${booking.bookingReference}`}
                            className="icon-action"
                            title="Edit booking"
                            type="button"
                            onClick={() => onEditBooking(booking)}
                          >
                            <EditIcon />
                          </button>
                          <button
                            aria-label={`Delete booking ${booking.bookingReference}`}
                            className="icon-action danger"
                            title="Delete booking"
                            type="button"
                            onClick={() => onDeleteBooking(booking)}
                          >
                            <TrashIcon />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {sortedBookings.length > 0 && (
          <div className="admin-request-footer customer-bookings-footer">
            <span>Showing {visibleBookings.length} of {sortedBookings.length} bookings</span>
            <div className="admin-request-pages">
              <button
                type="button"
                disabled={currentBookingPage === 1}
                onClick={() => setBookingsPage((current) => Math.max(1, current - 1))}
              >
                ‹
              </button>
              {Array.from({ length: totalBookingPages }, (_, index) => index + 1).slice(0, 5).map((page) => (
                <button
                  className={currentBookingPage === page ? 'active' : ''}
                  key={page}
                  type="button"
                  onClick={() => setBookingsPage(page)}
                >
                  {page}
                </button>
              ))}
              <button
                type="button"
                disabled={currentBookingPage === totalBookingPages}
                onClick={() => setBookingsPage((current) => Math.min(totalBookingPages, current + 1))}
              >
                ›
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  )
}
export function BookingDetailsPage({ booking, onBack }) {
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
          <DetailRow label="Technician" value={<CustomerBookingTechnician booking={booking} size="large" />} />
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
export function PaymentPage() {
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
export function FeedbackPage({ bookings, feedbackForm, feedbackLoadError, feedbacks, loading, onChange, onRatingChange, onSubmit }) {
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

      <section className="grid-2 feedback-layout">
        <form className="card feedback-card" onSubmit={onSubmit}>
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
              placeholder="Enter Feedback Comment"
              required
              value={feedbackForm.comment}
            />
          </div>
          <div className="feedback-actions">
            <button className="btn" type="submit" disabled={loading || availableBookings.length === 0}>
              {loading ? 'Submitting...' : 'Submit Feedback'}
            </button>
          </div>
          {completedBookings.length === 0 && <p className="feedback-note">No completed bookings are ready for feedback.</p>}
          {completedBookings.length > 0 && availableBookings.length === 0 && <p className="feedback-note">Feedback has already been submitted for all completed bookings.</p>}
        </form>
        <div className="card feedback-card feedback-history-card">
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
export function ProfilePage({ customerName, email, loading, onChange, onSubmit, profileForm }) {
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
            <Field label="First Name" name="firstName" value={profileForm.firstName} onChange={onChange} maxLength="50" placeholder="Enter First Name" required />
            <Field label="Last Name" name="lastName" value={profileForm.lastName} onChange={onChange} maxLength="50" placeholder="Enter Last Name" required />
          </div>
          <Field label="Email" name="profileEmail" value={email || ''} readOnly />
          <ContactNumberField label="Contact Number" name="contactNumber" value={profileForm.contactNumber} onChange={onChange} required />
          <Field label="Address" name="address" value={profileForm.address} onChange={onChange} placeholder="Enter Address" required />
          <div className="actions"><button className="btn" type="submit" disabled={loading}>{loading ? 'Saving...' : 'Save Profile'}</button></div>
        </form>
      </section>
    </>
  )
}
