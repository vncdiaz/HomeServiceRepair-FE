export const initialBookingForm = {
  deviceBrand: '',
  deviceModel: '',
  repairCategory: 'SCREEN_REPAIR',
  issueDescription: '',
  fullAddress: '',
  mapSearch: '',
  pinnedLocation: '',
  latitude: '',
  longitude: '',
  preferredDate: '',
  preferredTime: '',
  paymentMethod: 'CASH',
}

export function getEmptyBookingForm() {
  return { ...initialBookingForm }
}

export function clearBookingFields(setBookingForm, setLocationSuggestions) {
  setBookingForm(getEmptyBookingForm())
  setLocationSuggestions([])
}
