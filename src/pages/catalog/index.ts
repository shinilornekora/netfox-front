import { lazy } from 'react';

// Публичный API страницы: сам компонент (отдельный чанк).
export const CatalogPage = lazy(() => import(/* webpackChunkName: "page-catalog" */ './ui/CatalogPage'));
