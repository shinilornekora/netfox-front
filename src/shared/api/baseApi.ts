// Единый API-слайс RTK Query. Эндпоинты добавляются в него по доменам
// gateway (identity, catalog, billing, playback) через injectEndpoints.
// Кэш и связи между экранами описаны тегами: мутация инвалидирует тег —
// все открытые запросы с этим тегом перезапрашиваются сами.
import { createApi } from '@reduxjs/toolkit/query/react';
import { baseQuery } from './baseQuery';

export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery,
  tagTypes: [
    'Title',
    'Offer',
    'TitleState',
    'Continue',
    'Watchlist',
    'History',
    'Wallet',
    'Devices',
    'Orders',
    'Revenue',
  ],
  endpoints: () => ({}),
});

/** Данные, которые зависят от того, кто вошёл: сбрасываются при входе и выходе. */
export const USER_TAGS = [
  'Title',
  'Offer',
  'TitleState',
  'Continue',
  'Watchlist',
  'History',
  'Wallet',
  'Devices',
  'Orders',
  'Revenue',
] as const;

export const enc = encodeURIComponent;
