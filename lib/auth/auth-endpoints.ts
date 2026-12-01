export const AUTH_ENDPOINTS = {
  proxy: '/api/auth',
  profileProxy: '/api/auth/profile',
  ordersProxy: '/api/orders',
  backend: {
    login: '/api/auth/login',
    register: '/api/auth/register',
    profile: '/api/auth/me',
    orders: '/api/orders',
  },
} as const
