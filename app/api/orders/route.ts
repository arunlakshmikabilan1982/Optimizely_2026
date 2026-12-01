import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { AUTH_API_BASE_URL } from '@/lib/api/api-base'
import { apiManager } from '@/lib/api/api-manager'
import { AUTH_ENDPOINTS } from '@/lib/auth/auth-endpoints'
import { isOrderHistoryItem } from '@/lib/orders/order-types'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export async function GET() {
  const token = (await cookies()).get('auth_token')?.value
  if (!token) {
    return NextResponse.json(
      { message: 'Sign in to view your orders.' },
      { status: 401 }
    )
  }

  let result
  try {
    result = await apiManager(
      AUTH_ENDPOINTS.backend.orders,
      { headers: { Authorization: `Bearer ${token}` } },
      AUTH_API_BASE_URL
    )
  } catch (error) {
    console.error('Unable to reach the order history endpoint.', error)
    return NextResponse.json(
      { message: 'The order service is unavailable. Please try again.' },
      { status: 502 }
    )
  }

  if (!result.ok) {
    return NextResponse.json(
      {
        message:
          result.status === 401
            ? 'Your session has expired. Please sign in again.'
            : 'Unable to load your order history.',
      },
      { status: result.status === 401 ? 401 : 502 }
    )
  }

  const data = result.data
  if (
    !isRecord(data) ||
    !Array.isArray(data.orders) ||
    !data.orders.every(isOrderHistoryItem)
  ) {
    console.error('The backend returned an invalid order history.')
    return NextResponse.json(
      { message: 'The order service returned invalid order details.' },
      { status: 502 }
    )
  }

  return NextResponse.json({ orders: data.orders })
}
