import { lazy } from 'react';

// Публичный API страницы: сам компонент (отдельный чанк).
export const WatchlistPage = lazy(
  () => import(/* webpackChunkName: "page-watchlist" */ './ui/WatchlistPage'),
);
