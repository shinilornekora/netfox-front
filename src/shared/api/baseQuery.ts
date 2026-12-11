// Базовый запрос RTK Query к gateway Плёнки (/api).
//
// Сессия — HttpOnly-cookie plenka_sid: JS её не видит и не хранит, поэтому
// в приложении нет «токена», а состояние входа — это ответ /auth/session.
// Каждый запрос несёт X-Plenka-Client: без него gateway отклоняет изменяющие
// запросы (защита от CSRF). Если сервер ответил 401 на обычный запрос, значит
// сессия истекла или отозвана с другого устройства — диспатчим sessionExpired.
import { createAction } from '@reduxjs/toolkit';
import {
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryMeta,
} from '@reduxjs/toolkit/query/react';
import { toApiError, type ApiError } from './errors';

export const API_BASE = '/api';
export const CLIENT_HEADER = 'X-Plenka-Client';
export const CLIENT_ID = 'netfox/1';
const TIMEOUT_MS = 15_000;

/** Сервер ответил 401 на запрос, которому нужна сессия. */
export const sessionExpired = createAction('api/sessionExpired');

/** Query-параметры без пустых значений: '', null, undefined и false не отправляются. */
export function toSearch(params: Record<string, unknown>): string {
  const s = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === '' || v === false) continue;
    s.set(k, String(v));
  }
  return s.toString();
}

const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost';

const rawBaseQuery = fetchBaseQuery({
  baseUrl: origin + API_BASE,
  credentials: 'same-origin',
  timeout: TIMEOUT_MS,
  paramsSerializer: toSearch,
  prepareHeaders: (headers) => {
    headers.set('Accept', 'application/json');
    headers.set(CLIENT_HEADER, CLIENT_ID);
    return headers;
  },
});

export const baseQuery: BaseQueryFn<
  string | FetchArgs,
  unknown,
  ApiError,
  object,
  FetchBaseQueryMeta
> = async (args, api, extra) => {
  const res = await rawBaseQuery(args, api, extra);
  if (res.error === undefined) return { data: res.data, meta: res.meta };
  const url = typeof args === 'string' ? args : args.url;
  if (res.error.status === 401 && !url.startsWith('/auth/')) api.dispatch(sessionExpired());
  return { error: toApiError(res.error), meta: res.meta };
};
