import { lazy } from 'react';

// Публичный API страницы: сам компонент (отдельный чанк).
export const AdminTitlesPage = lazy(
  () => import(/* webpackChunkName: "page-admin-titles" */ './ui/AdminTitlesPage'),
);
