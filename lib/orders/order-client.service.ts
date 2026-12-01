import { apiManager, ApiRequestError } from '@/lib/api/api-manager'
import { AUTH_ENDPOINTS } from '@/lib/auth/auth-endpoints'
import {
  isOrderHistoryItem,
  type OrderHistoryItem,
} from '@/lib/orders/order-types'

export const orderService = {
  async getOrders(): Promise<OrderHistoryItem[]> {
    const result = await apiManager(AUTH_ENDPOINTS.ordersProxy)
    if (!result.ok) {
      throw new ApiRequestError(
        `Order history request failed (${result.status}).`,
        result.status,
        result.data
      )
    }

    if (
      typeof result.data !== 'object' ||
      result.data === null ||
      !('orders' in result.data) ||
      !Array.isArray(result.data.orders) ||
      !result.data.orders.every(isOrderHistoryItem)
    ) {
      throw new Error('The order history endpoint returned invalid data.')
    }
    return result.data.orders
  },
}
