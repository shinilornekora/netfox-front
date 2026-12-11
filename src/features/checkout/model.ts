// Оплата — клиентская сторона саги billing.
//
//  - Idempotency-Key создаётся при открытии окна и живёт, пока окно открыто:
//    двойной клик или повтор после обрыва сети вернут тот же заказ (200), а не второй.
//  - 201 — оплачено; 402 — банк отказал (заказ в теле ответа, это результат, а не сбой);
//  - 202 — банк не ответил: заказ «в обработке», опрашиваем GET /orders/{id},
//    пока recovery на сервере не доведёт его до конца.
//  - После отказа ключ меняется: повтор с той же карты — это уже новый заказ.
//
// Запросы — эндпоинты RTK Query (checkout, order); слайс хранит только шаг окна.
// После оплаты инвалидируются теги Wallet/Offer/Orders/Revenue — кошелёк,
// права на тайтл и продажи перечитаются сами, где бы они ни были открыты.
import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { baseApi, billingApi, errorText } from '@/shared/api';
import type { Order } from '@/shared/api/types';
import { newKey } from '@/shared/lib/id';
import type { RootState } from '@/shared/lib/redux';

export interface CheckoutTarget {
  kind: 'subscription' | 'purchase';
  plan_id?: string;
  title_id?: string;
  /** Что покупаем — для заголовка окна. */
  label: string;
  amount_kopecks: number;
}

export type Phase = 'form' | 'paying' | 'polling' | 'done' | 'failed';

export interface CheckoutState {
  target: CheckoutTarget | null;
  /** Idempotency-Key текущего заказа. */
  key: string;
  order: Order | null;
  error: string | null;
  phase: Phase;
}

/** Пауза между опросами заказа; в тестах — 0. */
export const pollDelay = { ms: 1500 };

const initialState: CheckoutState = { target: null, key: '', order: null, error: null, phase: 'form' };

const phaseAfter = (o: Order, current: Phase): Phase =>
  o.status === 'completed' ? 'done' : o.status === 'charging' ? current : 'failed';

export const checkoutSlice = createSlice({
  name: 'checkout',
  initialState,
  reducers: {
    opened: {
      // Ключ генерируется в prepare: редьюсер остаётся чистой функцией.
      reducer(s, a: PayloadAction<{ target: CheckoutTarget; key: string }>) {
        s.target = a.payload.target;
        s.key = a.payload.key;
        s.order = null;
        s.error = null;
        s.phase = 'form';
      },
      prepare: (target: CheckoutTarget) => ({ payload: { target, key: newKey() } }),
    },
    closed(s) {
      s.target = null;
    },
    /** Отказ банка: следующий заход — новый заказ с новым ключом. */
    retried: {
      reducer(s, a: PayloadAction<string>) {
        s.key = a.payload;
        s.order = null;
        s.phase = 'form';
      },
      prepare: () => ({ payload: newKey() }),
    },
    payStarted(s) {
      s.phase = 'paying';
      s.error = null;
    },
    payAnswered(s, a: PayloadAction<Order>) {
      s.order = a.payload;
      s.phase = phaseAfter(a.payload, 'polling');
    },
    payFailed(s, a: PayloadAction<string>) {
      s.phase = 'form';
      s.error = a.payload;
    },
    polled(s, a: PayloadAction<Order>) {
      s.order = a.payload;
      s.phase = phaseAfter(a.payload, s.phase);
    },
  },
});

export const { opened, closed, retried } = checkoutSlice.actions;
const { payStarted, payAnswered, payFailed, polled } = checkoutSlice.actions;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Оплата прошла: права и кошелёк изменились — сбрасываем их кэш. */
const paid = () => baseApi.util.invalidateTags(['Wallet', 'Offer', 'Orders', 'Revenue']);

/** Пока заказ в обработке и окно открыто — опрашиваем его (GET /billing/orders/{id}). */
const pollOrder = createAsyncThunk('checkout/poll', async (id: string, { getState, dispatch }) => {
  while ((getState() as RootState).checkout.target !== null) {
    await sleep(pollDelay.ms);
    const res = await dispatch(
      billingApi.endpoints.order.initiate(id, { forceRefetch: true, subscribe: false }),
    );
    // Сеть моргнула — заказ никуда не делся, спрашиваем ещё раз.
    if (!res.data) continue;
    dispatch(polled(res.data));
    if (res.data.status === 'completed') dispatch(paid());
    if (res.data.status !== 'charging') return;
  }
});

/** «Оплатить»: заказ с ключом идемпотентности, затем — опрос, если банк не ответил сразу. */
export const submitted = createAsyncThunk('checkout/submit', async (card: string, { getState, dispatch }) => {
  const { target, key, phase } = (getState() as RootState).checkout;
  if (!target || phase !== 'form') return;
  dispatch(payStarted());
  const res = await dispatch(
    billingApi.endpoints.checkout.initiate({
      key,
      body: {
        kind: target.kind,
        plan_id: target.plan_id,
        title_id: target.title_id,
        card_number: card.replace(/\D/g, ''),
      },
    }),
  );
  if (!res.data) {
    dispatch(payFailed(errorText(res.error) ?? 'Неизвестная ошибка'));
    return;
  }
  const { order } = res.data;
  dispatch(payAnswered(order));
  if (order.status === 'completed') dispatch(paid());
  else if (order.status === 'charging') await dispatch(pollOrder(order.id));
});

export const selectCheckout = (s: RootState) => s.checkout;
