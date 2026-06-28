export const sessionExpiredModal = {
  type: 'session-expired',
  title: 'Session Expired',
  text: 'Your session expired. Please log in again.',
}

export function getStoredSessionState() {
  const saved = localStorage.getItem('hsr.customer.session')

  if (!saved) return { expired: false, session: null }

  try {
    const storedSession = JSON.parse(saved)

    if (isSessionExpired(storedSession)) {
      localStorage.removeItem('hsr.customer.session')
      return { expired: true, session: null }
    }

    return { expired: false, session: storedSession }
  } catch {
    localStorage.removeItem('hsr.customer.session')
    return { expired: false, session: null }
  }
}

export function getSessionRole(session) {
  return String(session?.role || session?.activeRole || '').toUpperCase()
}

export function getSessionExpiryTime(session) {
  if (!session?.expiresAt) return null

  const expiresAt = Date.parse(session.expiresAt)
  return Number.isFinite(expiresAt) ? expiresAt : null
}

export function isSessionExpired(session) {
  const expiresAt = getSessionExpiryTime(session)
  return expiresAt !== null && expiresAt <= Date.now()
}

export function getSessionExpiryDelay(session) {
  const expiresAt = getSessionExpiryTime(session)
  return expiresAt === null ? null : Math.max(expiresAt - Date.now(), 0)
}

export function getCustomerName(customer) {
  const name = [customer?.firstName, customer?.lastName]
    .map((part) => String(part || '').trim())
    .filter(Boolean)
    .join(' ')

  return name || customer?.email || 'Customer'
}

export function getCustomerInitials(customerName) {
  const initials = String(customerName || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')

  return initials || 'C'
}

export function isExpectedRole(session, expectedRole) {
  return getSessionRole(session) === expectedRole
}

export function customerToProfileForm(customer) {
  return {
    version: customer?.version,
    firstName: customer?.firstName || '',
    lastName: customer?.lastName || '',
    contactNumber: customer?.contactNumber || '',
    address: customer?.address || '',
  }
}

export function getInitialView(initialView, session, initialPath) {
  if (initialView) return initialView
  if (session && getSessionRole(session) === 'TECHNICIAN' && session.forcePasswordChange) return 'technician-login'
  if (session) return 'dashboard'

  const pathname = initialPath || globalThis.location?.pathname || '/'

  if (pathname.startsWith('/phoneRepairAdmin')) {
    if (pathname.includes('technician')) return 'technician-login'
    if (pathname.includes('admin')) return 'admin-login'
    return 'staff-landing'
  }

  return 'landing'
}

export function getPublicEntryView() {
  const pathname = globalThis.location?.pathname || '/'
  return pathname.startsWith('/phoneRepairAdmin') ? 'staff-landing' : 'landing'
}
