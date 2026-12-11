// billing: тарифы, оплата, кошелёк зрителя, права на тайтл и продажи (админ).
import { baseApi, enc } from './baseApi';
import type { Offer, Order, OrderStatus, Plan, Revenue, Wallet } from './types';

export interface CheckoutIn {
  kind: 'subscription' | 'purchase';
  plan_id?: string;
  title_id?: string;
  card_number: string;
}

export interface OrdersPage {
  items: Order[];
  next_before: string;
}

export const billingApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    plans: build.query<Plan[], void>({
      query: () => '/billing/plans',
      transformResponse: (r: { items: Plan[] }) => r.items,
    }),
    /**
     * POST /billing/checkout с ключом идемпотентности. 201 — оплачено;
     * 202 — исход выясняется (опрашиваем заказ); 200 — повтор с тем же ключом;
     * 402 — банк отказал: это результат, а не сбой, заказ с причиной — в теле.
     */
    checkout: build.mutation<{ status: number; order: Order }, { body: CheckoutIn; key: string }>({
      query: ({ body, key }) => ({
        url: '/billing/checkout',
        method: 'POST',
        body,
        headers: { 'Idempotency-Key': key },
        validateStatus: (res) => res.ok || res.status === 402,
      }),
      transformResponse: (order: Order, meta) => ({ status: meta?.response?.status ?? 0, order }),
    }),
    order: build.query<Order, string>({
      query: (id) => `/billing/orders/${enc(id)}`,
      keepUnusedDataFor: 0,
    }),
    wallet: build.query<Wallet, void>({
      query: () => '/billing/wallet',
      providesTags: ['Wallet'],
    }),
    autoRenew: build.mutation<null, boolean>({
      query: (enabled) => ({ url: '/billing/subscription/auto-renew', method: 'POST', body: { enabled } }),
      invalidatesTags: ['Wallet'],
    }),
    offer: build.query<Offer, string>({
      query: (titleId) => `/billing/offers/${enc(titleId)}`,
      providesTags: (_r, _e, id) => [{ type: 'Offer', id }],
    }),

    /** По 30 заказов, следующая страница — по next_before (created_at последнего). */
    adminOrders: build.infiniteQuery<OrdersPage, { status: OrderStatus | '' }, string>({
      infiniteQueryOptions: {
        initialPageParam: '',
        getNextPageParam: (last) => last.next_before || undefined,
      },
      query: ({ queryArg, pageParam }) => ({
        url: '/billing/admin/orders',
        params: { status: queryArg.status, before: pageParam },
      }),
      providesTags: ['Orders'],
    }),
    refundOrder: build.mutation<Order, { id: string; reason: string }>({
      query: ({ id, reason }) => ({
        url: `/billing/admin/orders/${enc(id)}/refund`,
        method: 'POST',
        body: { reason },
      }),
      invalidatesTags: (_r, e) => (e ? [] : ['Orders', 'Revenue']),
    }),
    revenue: build.query<Revenue, void>({
      query: () => '/billing/admin/revenue',
      providesTags: ['Revenue'],
    }),
  }),
});

export const {
  usePlansQuery,
  useCheckoutMutation,
  useOrderQuery,
  useWalletQuery,
  useAutoRenewMutation,
  useOfferQuery,
  useAdminOrdersInfiniteQuery,
  useRefundOrderMutation,
  useRevenueQuery,
} = billingApi;
