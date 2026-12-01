export type OrderPaymentMethod = 'card' | 'paypal' | 'apple-pay' | 'google-pay'

export type OrderPackage = {
  id: string
  name: string
  priceMonthly: number
  channelsCount: string
  description: string
  highlights: string[]
}

export type OrderAddOn = {
  id: string
  name: string
  priceMonthly: number
  pricePeriod: string
}

export type OrderHistoryItem = {
  id: string
  transactionId: string
  account: {
    fullName: string
    email: string
  }
  package: OrderPackage
  addOns: OrderAddOn[]
  paymentMethod: {
    type: OrderPaymentMethod
    last4?: string
  }
  billingZip: string
  amountCharged: number
  createdAt: string
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isPackage(value: unknown): value is OrderPackage {
  if (!isRecord(value)) return false
  return (
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.priceMonthly === 'number' &&
    Number.isFinite(value.priceMonthly) &&
    typeof value.channelsCount === 'string' &&
    typeof value.description === 'string' &&
    Array.isArray(value.highlights) &&
    value.highlights.every((item) => typeof item === 'string')
  )
}

function isAddOn(value: unknown): value is OrderAddOn {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.priceMonthly === 'number' &&
    Number.isFinite(value.priceMonthly) &&
    typeof value.pricePeriod === 'string'
  )
}

function isPaymentMethod(
  value: unknown
): value is OrderHistoryItem['paymentMethod'] {
  if (!isRecord(value)) return false
  if (
    value.type !== 'card' &&
    value.type !== 'paypal' &&
    value.type !== 'apple-pay' &&
    value.type !== 'google-pay'
  ) {
    return false
  }
  return value.type !== 'card' || (typeof value.last4 === 'string' && /^\d{4}$/.test(value.last4))
}

export function isOrderHistoryItem(value: unknown): value is OrderHistoryItem {
  if (!isRecord(value) || !isRecord(value.account)) return false

  return (
    typeof value.id === 'string' &&
    typeof value.transactionId === 'string' &&
    typeof value.account.fullName === 'string' &&
    typeof value.account.email === 'string' &&
    isPackage(value.package) &&
    Array.isArray(value.addOns) &&
    value.addOns.every(isAddOn) &&
    isPaymentMethod(value.paymentMethod) &&
    typeof value.billingZip === 'string' &&
    /^\d{5}$/.test(value.billingZip) &&
    typeof value.amountCharged === 'number' &&
    Number.isFinite(value.amountCharged) &&
    typeof value.createdAt === 'string'
  )
}
