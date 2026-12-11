import { lazy } from 'react';

// Публичный API страницы: сам компонент (отдельный чанк).
export const TitleEditPage = lazy(
  () => import(/* webpackChunkName: "page-title-edit" */ './ui/TitleEditPage'),
);
