import { lazy } from 'react';

// Публичный API страницы: сам компонент (отдельный чанк).
export const ProfilePage = lazy(() => import(/* webpackChunkName: "page-profile" */ './ui/ProfilePage'));
