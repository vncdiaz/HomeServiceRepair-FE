import React, { useEffect, useState } from 'react'
import { clearBookingFields } from '../../bookingForm'
import { ActionModal, StatusMessage } from '../shared/SharedUi'
import {
  BookRepairPage,
  BookingDetailsPage,
  CustomerDashboard,
  FeedbackPage,
  MyBookingsPage,
  ProfilePage,
} from './CustomerScreens'

export function CustomerShell({
  actionModal,
  activeModule,
  bookingForm,
  bookings,
  customer,
  customerInitials,
  customerName,
  feedbackForm,
  feedbackLoadError,
  feedbacks,
  loading,
  locationLoading,
  locationSuggestions,
  message,
  profileForm,
  selectedBooking,
  session,
  setActiveModule,
  setBookingForm,
  setFeedbackForm,
  setLocationSuggestions,
  setProfileForm,
  onActionModalClose,
  onBookingChange,
  onCreateBooking,
  onDeleteBooking,
  onEditBooking,
  onFeedbackSubmit,
  onLogout,
  onPinLocation,
  onProfileSubmit,
  onSearchLocation,
  onSelectLocation,
  onUpdateBooking,
  onViewBooking,
}) {
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false)
  const customerModules = [
    ['dashboard', 'Dashboard'],
    ['my-bookings', 'My Bookings'],
    ['feedback', 'Feedback'],
  ]

  useEffect(() => {
    globalThis.scrollTo?.({
      top: 0,
      left: 0,
      behavior: 'auto',
    })
  }, [activeModule])

  return (
    <div className="customer-dashboard-app">
      <header className="customer-topbar">
        <div className="customer-brand">
          <span className="customer-brand-logo" aria-hidden="true">
            <svg viewBox="0 0 44 44" xmlns="http://www.w3.org/2000/svg">
              <path d="M22 4 8 14v20a4 4 0 0 0 4 4h20a4 4 0 0 0 4-4V14L22 4Z" fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" />
              <rect x="17" y="14" width="10" height="20" rx="3" fill="none" stroke="#111827" strokeWidth="3" />
              <path d="M20 18h4M20 30h4" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
            </svg>
          </span>
          <span>Phone Repair Home Service</span>
        </div>

        <nav className="customer-navlinks" aria-label="Customer dashboard navigation">
          {customerModules.map(([module, label]) => (
            <button
              className={activeModule === module ? 'active' : ''}
              key={module}
              type="button"
              onClick={() => setActiveModule(module)}
            >
              {label}
            </button>
          ))}
        </nav>

        <div className="customer-profile-menu">
          <button
            className="customer-profile-chip"
            type="button"
            aria-expanded={isProfileMenuOpen}
            aria-haspopup="menu"
            onClick={() => setIsProfileMenuOpen((current) => !current)}
          >
            <div className="customer-avatar">{customerInitials}</div>
            <div>
              <strong>{customerName}</strong>
            </div>
            <span className="customer-profile-chevron" aria-hidden="true">⌄</span>
          </button>

          {isProfileMenuOpen && (
            <div className="customer-profile-dropdown" role="menu">
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setActiveModule('profile')
                  setIsProfileMenuOpen(false)
                }}
              >
                Profile
              </button>
              <button type="button" role="menuitem" onClick={onLogout}>
                Logout
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="customer-main">
        {message && <StatusMessage message={message} />}

        {activeModule === 'dashboard' && (
          <CustomerDashboard
            bookings={bookings}
            customer={customer}
            customerName={customerName}
            onNavigate={setActiveModule}
            onStartRequest={(quickBooking) => {
              setBookingForm((current) => ({
                ...current,
                ...quickBooking,
              }))
              setActiveModule('book-repair')
            }}
          />
        )}

        {activeModule === 'book-repair' && (
          <BookRepairPage
            bookingForm={bookingForm}
            customer={customer}
            locationLoading={locationLoading}
            locationSuggestions={locationSuggestions}
            loading={loading}
            onChange={onBookingChange}
            onClear={() => clearBookingFields(setBookingForm, setLocationSuggestions)}
            onPinLocation={onPinLocation}
            onSearchLocation={onSearchLocation}
            onSelectLocation={onSelectLocation}
            onSubmit={onCreateBooking}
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
            onChange={onBookingChange}
            onClear={() => clearBookingFields(setBookingForm, setLocationSuggestions)}
            onPinLocation={onPinLocation}
            onSearchLocation={onSearchLocation}
            onSelectLocation={onSelectLocation}
            onSubmit={onUpdateBooking}
          />
        )}

        {activeModule === 'my-bookings' && (
          <MyBookingsPage
            bookings={bookings}
            onDeleteBooking={onDeleteBooking}
            onEditBooking={onEditBooking}
            onViewBooking={onViewBooking}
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
            onChange={(event) => {
              const { name, value } = event.target
              setFeedbackForm((current) => ({ ...current, [name]: value }))
            }}
            onRatingChange={(rating) => setFeedbackForm((current) => ({ ...current, rating: String(rating) }))}
            onSubmit={onFeedbackSubmit}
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
            onSubmit={onProfileSubmit}
            profileForm={profileForm}
          />
        )}
      </main>

      {actionModal && (
        <ActionModal
          modal={actionModal}
          onClose={onActionModalClose}
        />
      )}
    </div>
  )
}
