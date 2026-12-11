// Публичный API слоя shared/api: RTK Query (baseApi + эндпоинты по доменам gateway),
// типы контракта и ошибка ApiError.
export { baseApi, USER_TAGS } from './baseApi';
export { sessionExpired, API_BASE, CLIENT_HEADER, CLIENT_ID } from './baseQuery';
export { errorText, isApiError, type ApiError } from './errors';
export * from './identityApi';
export * from './catalogApi';
export * from './billingApi';
export * from './playbackApi';
export type * from './types';
