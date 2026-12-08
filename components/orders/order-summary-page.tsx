'use client'

import { TrackedLink } from '@/components/analytics/tracked-link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { ApiRequestError } from '@/lib/api/api-manager'
import { orderService } from '@/lib/orders/order-client.service'
import type {
  OrderHistoryItem,
  OrderPaymentMethod,
} from '@/lib/orders/order-types'

const paymentMethodLabels: Record<OrderPaymentMethod, string> = {
  card: 'Card',
  paypal: 'PayPal',
  'apple-pay': 'Apple Pay',
  'google-pay': 'Google Pay',
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(value)
}

function formatDate(value: string): string {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'Date unavailable' : date.toLocaleString()
}

function paymentDescription(order: OrderHistoryItem): string {
  return order.paymentMethod.type === 'card'
    ? `Card ending in ${order.paymentMethod.last4}`
    : paymentMethodLabels[order.paymentMethod.type]
}

function getOrderErrorMessage(error: unknown): string {
  if (
    error instanceof ApiRequestError &&
    typeof error.responseData === 'object' &&
    error.responseData !== null &&
    'message' in error.responseData &&
    typeof error.responseData.message === 'string'
  ) {
    return error.responseData.message
  }
  return 'Unable to load your orders. Please try again.'
}

export default function OrderSummaryPage({ locale }: { locale: string }) {
  const router = useRouter()
  const [orders, setOrders] = useState<OrderHistoryItem[]>([])
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let active = true

    orderService
      .getOrders()
      .then((savedOrders) => {
        if (active) setOrders(savedOrders)
      })
      .catch((error: unknown) => {
        console.error('Unable to load order history.', error)
        if (!active) return

        if (error instanceof ApiRequestError && error.status === 401) {
          router.replace(`/${locale}/login`)
          return
        }
        setErrorMessage(getOrderErrorMessage(error))
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [locale, router])

  return (
    <main className="mx-auto min-h-[70vh] w-full max-w-5xl px-4 py-10 text-white sm:px-6 lg:px-8">
      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Order summary</h1>
          <p className="mt-1 text-sm text-gray-400">
            Your completed orders and purchase details.
          </p>
        </div>
        <TrackedLink
          href={`/${locale}/packages`}
          eventType="navigation"
          eventProperties={{
            action: 'select',
            link_name: 'Browse packages',
            page_name: 'order_summary',
          }}
          className="rounded-full border border-white/15 px-4 py-2 text-sm font-semibold text-white hover:bg-white/10"
        >
          Browse packages
        </TrackedLink>
      </div>

      {isLoading ? (
        <p className="rounded-xl border border-white/10 bg-white/5 p-5 text-sm text-gray-300">
          Loading your orders...
        </p>
      ) : errorMessage ? (
        <p
          className="rounded-xl border border-red-400/30 bg-red-400/10 p-5 text-sm text-red-200"
          role="alert"
        >
          {errorMessage}
        </p>
      ) : orders.length === 0 ? (
        <p className="rounded-xl border border-white/10 bg-white/5 p-5 text-sm text-gray-300">
          No orders made while signed in are available yet.
        </p>
      ) : (
        <div className="space-y-5">
          {orders.map((order) => (
            <article
              key={order.id}
              className="rounded-2xl border border-white/10 bg-[#080b1b] p-5 shadow-xl sm:p-7"
            >
              <header className="mb-5 flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-4">
                <div>
                  <h2 className="text-lg font-semibold">
                    Order {order.transactionId}
                  </h2>
                  <p className="mt-1 text-sm text-gray-400">
                    {formatDate(order.createdAt)}
                  </p>
                </div>
                <span className="rounded-full bg-emerald-400/10 px-3 py-1 text-xs font-semibold text-emerald-300">
                  Completed
                </span>
              </header>

              <div className="grid gap-5 sm:grid-cols-2">
                <section>
                  <h3 className="mb-3 text-sm font-semibold text-gray-300">
                    Package
                  </h3>
                  <div className="flex items-start justify-between gap-3 text-sm">
                    <span>
                      <span className="block font-medium">{order.package.name}</span>
                      <span className="text-xs text-gray-400">
                        {order.package.channelsCount}
                      </span>
                    </span>
                    <span className="shrink-0">
                      {formatCurrency(order.package.priceMonthly)}/mo
                    </span>
                  </div>
                  {order.addOns.length > 0 && (
                    <ul className="mt-3 space-y-2 border-t border-white/10 pt-3">
                      {order.addOns.map((addOn) => (
                        <li
                          key={addOn.id}
                          className="flex justify-between gap-3 text-sm"
                        >
                          <span>
                            {addOn.name}
                            <span className="block text-xs text-gray-400">
                              {addOn.pricePeriod}
                            </span>
                          </span>
                          <span className="shrink-0">
                            {formatCurrency(addOn.priceMonthly)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>

                <dl className="space-y-3 text-sm">
                  <div className="flex justify-between gap-3">
                    <dt className="text-gray-400">Account</dt>
                    <dd className="text-right">
                      {order.account.fullName}
                      <span className="block text-xs text-gray-400">
                        {order.account.email}
                      </span>
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-gray-400">Payment method</dt>
                    <dd>{paymentDescription(order)}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-gray-400">Billing ZIP</dt>
                    <dd>{order.billingZip}</dd>
                  </div>
                  <div className="flex justify-between gap-3 border-t border-white/10 pt-3 font-semibold">
                    <dt>Monthly total</dt>
                    <dd>{formatCurrency(order.amountCharged)}/mo</dd>
                  </div>
                </dl>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  )
}
