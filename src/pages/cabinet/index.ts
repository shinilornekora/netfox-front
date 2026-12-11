import { lazy } from 'react';

// Публичный API страницы: сам компонент (отдельный чанк).
export const CabinetPage = lazy(() => import(/* webpackChunkName: "page-cabinet" */ './ui/CabinetPage'));
