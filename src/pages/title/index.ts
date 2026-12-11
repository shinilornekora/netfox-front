import { lazy } from 'react';

// Публичный API страницы: сам компонент (отдельный чанк).
export const TitlePage = lazy(() => import(/* webpackChunkName: "page-title" */ './ui/TitlePage'));
