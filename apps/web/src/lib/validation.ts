export function digitsOnly(value: string, maxLen?: number) {
  const cleaned = value.replace(/\D/g, '')
  return maxLen ? cleaned.slice(0, maxLen) : cleaned
}

export function decimalOnly(value: string, maxDecimals = 2) {
  let cleaned = value.replace(/[^\d.]/g, '')
  const firstDot = cleaned.indexOf('.')
  if (firstDot !== -1) {
    cleaned = cleaned.slice(0, firstDot + 1) + cleaned.slice(firstDot + 1).replace(/\./g, '')
    const [whole, frac = ''] = cleaned.split('.')
    cleaned = `${whole}.${frac.slice(0, maxDecimals)}`
  }
  return cleaned
}

export function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
}

export function isValidIndianMobile(phone: string) {
  return /^[6-9]\d{9}$/.test(digitsOnly(phone, 10))
}

export function isValidGstin(gstin: string) {
  if (!gstin.trim()) return true
  return /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(gstin.trim().toUpperCase())
}

export function isStrongPassword(password: string) {
  return password.length >= 8 && /[A-Za-z]/.test(password) && /\d/.test(password)
}

export function isPersonName(name: string) {
  return /^[A-Za-z][A-Za-z .']{1,79}$/.test(name.trim())
}

export type RegisterErrors = Partial<Record<'companyName' | 'adminName' | 'email' | 'phone' | 'password' | 'confirmPassword', string>>

export function validateRegistration(input: {
  companyName: string
  adminName: string
  email: string
  phone: string
  password: string
  confirmPassword: string
}): RegisterErrors {
  const errors: RegisterErrors = {}
  if (input.companyName.trim().length < 2) errors.companyName = 'Enter company / transport business name (min 2 characters).'
  if (!isPersonName(input.adminName)) errors.adminName = 'Enter admin full name using letters only.'
  if (!isValidEmail(input.email)) errors.email = 'Enter a valid work email address.'
  if (!isValidIndianMobile(input.phone)) errors.phone = 'Enter a valid 10-digit Indian mobile number.'
  if (!isStrongPassword(input.password)) errors.password = 'Password must be at least 8 characters with letters and numbers.'
  if (input.password !== input.confirmPassword) errors.confirmPassword = 'Passwords do not match.'
  return errors
}
