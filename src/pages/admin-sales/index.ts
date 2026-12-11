import { lazy } from 'react';

// Публичный API страницы: сам компонент (отдельный чанк).
export const SalesPage = lazy(() => import(/* webpackChunkName: "page-admin-sales" */ './ui/SalesPage'));
