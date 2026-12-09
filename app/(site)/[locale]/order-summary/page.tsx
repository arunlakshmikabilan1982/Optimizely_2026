import OrderSummaryPage from '@/components/orders/order-summary-page'

export default async function OrderSummaryRoute({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  return <OrderSummaryPage locale={locale} />
}
