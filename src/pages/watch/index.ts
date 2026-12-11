import { lazy } from 'react';

// Публичный API страницы: сам компонент (отдельный чанк).
export const WatchPage = lazy(() => import(/* webpackChunkName: "page-watch" */ './ui/WatchPage'));
