import { lazy } from 'react';

// Публичный API страницы: сам компонент (отдельный чанк).
export const PlansPage = lazy(() => import(/* webpackChunkName: "page-plans" */ './ui/PlansPage'));
