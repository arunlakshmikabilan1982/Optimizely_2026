import { randomUUID } from 'node:crypto'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { AUTH_API_BASE_URL } from '@/lib/api/api-base'
import { apiManager } from '@/lib/api/api-manager'
import { AUTH_ENDPOINTS } from '@/lib/auth/auth-endpoints'
import {
  getBillingZipError,
  getCardBrand,
  getCardNumberError,
  getCvvError,
  getExpirationError,
} from '@/lib/utils/payment-validation'

type CheckoutRequest = {
  fullName: unknown
  email: unknown
  cardNumber: unknown
  expiration: unknown
  cvv: unknown
  billingZip: unknown
  otp: unknown
  amount: unknown
  paymentMethod?: unknown
  selectedPackage: unknown
  selectedAddOns?: unknown
}

type PaymentMethod = 'card' | 'paypal' | 'apple-pay' | 'google-pay'
type OrderPackage = {
  id: string
  name: string
  priceMonthly: number
  channelsCount: string
  description: string
  highlights: string[]
}
type OrderAddOn = {
  id: string
  name: string
  priceMonthly: number
  pricePeriod: string
}

function isCheckoutRequest(value: unknown): value is CheckoutRequest {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function parseOrderPackage(value: unknown): OrderPackage | null {
  if (
    !isRecord(value) ||
    typeof value.id !== 'string' ||
    !value.id.trim() ||
    typeof value.name !== 'string' ||
    !value.name.trim() ||
    typeof value.priceMonthly !== 'number' ||
    !Number.isFinite(value.priceMonthly) ||
    value.priceMonthly <= 0 ||
    typeof value.channelsCount !== 'string' ||
    typeof value.description !== 'string' ||
    !Array.isArray(value.highlights) ||
    !value.highlights.every((item) => typeof item === 'string')
  ) {
    return null
  }

  return {
    id: value.id.trim(),
    name: value.name.trim(),
    priceMonthly: value.priceMonthly,
    channelsCount: value.channelsCount,
    description: value.description,
    highlights: value.highlights,
  }
}

function parseOrderAddOns(value: unknown): OrderAddOn[] | null {
  if (!Array.isArray(value)) return null
  const addOns: OrderAddOn[] = []
  for (const addOn of value) {
    if (
      !isRecord(addOn) ||
      typeof addOn.id !== 'string' ||
      !addOn.id.trim() ||
      typeof addOn.name !== 'string' ||
      !addOn.name.trim() ||
      typeof addOn.priceMonthly !== 'number' ||
      !Number.isFinite(addOn.priceMonthly) ||
      addOn.priceMonthly < 0 ||
      typeof addOn.pricePeriod !== 'string'
    ) {
      return null
    }
    addOns.push({
      id: addOn.id.trim(),
      name: addOn.name.trim(),
      priceMonthly: addOn.priceMonthly,
      pricePeriod: addOn.pricePeriod,
    })
  }
  return addOns
}

function isPaymentMethod(value: unknown): value is PaymentMethod {
  return (
    value === 'card' ||
    value === 'paypal' ||
    value === 'apple-pay' ||
    value === 'google-pay'
  )
}

export async function POST(request: Request) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json(
      { success: false, message: 'Please submit valid checkout details.' },
      { status: 400 }
    )
  }

  if (!isCheckoutRequest(body)) {
    return NextResponse.json(
      { success: false, message: 'Please submit valid checkout details.' },
      { status: 400 }
    )
  }

  const {
    fullName,
    email,
    cardNumber,
    expiration,
    cvv,
    billingZip,
    otp,
    amount,
    paymentMethod,
    selectedPackage,
    selectedAddOns,
  } = body
  const selectedPaymentMethod = paymentMethod ?? 'card'
  if (typeof otp !== 'string' || !/^\d{6}$/.test(otp) || otp !== '000000') {
    return NextResponse.json(
      {
        success: false,
        message:
          'Invalid verification code. Please check the code and try again.',
      },
      { status: 400 }
    )
  }

  const normalizedFullName = typeof fullName === 'string' ? fullName.trim() : ''
  const normalizedEmail = typeof email === 'string' ? email.trim() : ''
  const cleanCard =
    typeof cardNumber === 'string' ? cardNumber.replace(/\D/g, '') : ''
  const normalizedExpiration = typeof expiration === 'string' ? expiration : ''
  const normalizedBillingZip = typeof billingZip === 'string' ? billingZip : ''
  const normalizedAmount = typeof amount === 'number' ? amount : Number.NaN
  const packageSnapshot = parseOrderPackage(selectedPackage)
  const addOnSnapshots = parseOrderAddOns(selectedAddOns ?? [])
  const calculatedAmount =
    (packageSnapshot?.priceMonthly ?? 0) +
    (addOnSnapshots?.reduce((total, addOn) => total + addOn.priceMonthly, 0) ??
      0)
  const cardDetailsValid =
    selectedPaymentMethod !== 'card' ||
    (getCardNumberError(cleanCard) === null &&
      getExpirationError(normalizedExpiration) === null &&
      typeof cvv === 'string' &&
      getCvvError(cvv, getCardBrand(cleanCard)) === null)
  const validDetails =
    isPaymentMethod(selectedPaymentMethod) &&
    normalizedFullName.length > 0 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) &&
    cardDetailsValid &&
    getBillingZipError(normalizedBillingZip) === null &&
    packageSnapshot !== null &&
    addOnSnapshots !== null &&
    Math.abs(normalizedAmount - calculatedAmount) <= 0.01 &&
    Number.isFinite(normalizedAmount) &&
    normalizedAmount > 0 &&
    normalizedAmount <= 10000

  if (!validDetails) {
    return NextResponse.json(
      {
        success: false,
        message: 'Invalid payment or account details provided.',
      },
      { status: 400 }
    )
  }

  await new Promise((resolve) => setTimeout(resolve, 1500))

  if (selectedPaymentMethod === 'card' && /^0+$/.test(cleanCard)) {
    return NextResponse.json(
      {
        success: false,
        message: 'Card declined by issuing bank. Try another card.',
      },
      { status: 402 }
    )
  }

  const transactionId = `DTV-${randomUUID().replace(/-/g, '').slice(0, 12).toUpperCase()}`
  const receipt = {
    success: true,
    transactionId,
    account: {
      fullName: normalizedFullName,
      email: normalizedEmail,
    },
    paymentMethod:
      selectedPaymentMethod === 'card'
        ? {
            type: 'card',
            last4: cleanCard.slice(-4),
            expiration: normalizedExpiration,
          }
        : { type: selectedPaymentMethod },
    billing: {
      zipCode: normalizedBillingZip,
    },
    securityCodeVerified: selectedPaymentMethod === 'card',
    amountCharged: normalizedAmount,
    timestamp: new Date().toISOString(),
  }

  const token = (await cookies()).get('auth_token')?.value
  if (token) {
    let saveResult
    try {
      saveResult = await apiManager(
        AUTH_ENDPOINTS.backend.orders,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            transactionId,
            account: receipt.account,
            package: packageSnapshot,
            addOns: addOnSnapshots,
            paymentMethod:
              selectedPaymentMethod === 'card'
                ? { type: 'card', last4: cleanCard.slice(-4) }
                : { type: selectedPaymentMethod },
            billingZip: normalizedBillingZip,
            amountCharged: normalizedAmount,
          }),
        },
        AUTH_API_BASE_URL
      )
    } catch (error) {
      console.error('Unable to reach the order storage endpoint.', error)
      return NextResponse.json(
        { success: false, message: 'Unable to save your order. Please retry.' },
        { status: 502 }
      )
    }

    if (!saveResult.ok) {
      return NextResponse.json(
        {
          success: false,
          message:
            saveResult.status === 401
              ? 'Your session has expired. Please sign in again.'
              : 'Unable to save your order. Please retry.',
        },
        { status: saveResult.status === 401 ? 401 : 502 }
      )
    }

    if (!isRecord(saveResult.data) || saveResult.data.success !== true) {
      console.error('The order storage endpoint returned an invalid response.')
      return NextResponse.json(
        { success: false, message: 'Unable to confirm that your order was saved.' },
        { status: 502 }
      )
    }
  }

  return NextResponse.json(receipt)
}
