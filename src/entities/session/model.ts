// Сессия зрителя. Сама сессия — HttpOnly-cookie plenka_sid, JS её не видит;
// здесь только статус и профиль. Запросы (вход, регистрация, выход, профиль)
// — эндпоинты RTK Query в shared/api; слайс слушает их результаты матчерами.
import { createSlice, isAnyOf, type PayloadAction } from '@reduxjs/toolkit';
import { identityApi, sessionExpired } from '@/shared/api';
import type { Role, User } from '@/shared/api/types';
import type { RootState } from '@/shared/lib/redux';

export type AuthStatus = 'unknown' | 'authenticated' | 'anonymous';

export interface SessionState {
  status: AuthStatus;
  user: User | null;
}

const initialState: SessionState = { status: 'unknown', user: null };

const received = (s: SessionState, a: PayloadAction<User>) => {
  s.status = 'authenticated';
  s.user = a.payload;
};
const lost = (s: SessionState) => {
  s.status = 'anonymous';
  s.user = null;
};

const { session, login, register, logout, updateMe, revokeDevice } = identityApi.endpoints;

export const sessionSlice = createSlice({
  name: 'session',
  initialState,
  reducers: {},
  extraReducers: (b) =>
    b
      // 401 на запросе, которому нужна сессия: истекла или отозвана с другого устройства.
      .addCase(sessionExpired, lost)
      // Старт приложения: сессия восстановлена по cookie (или гость — user: null).
      .addMatcher(session.matchFulfilled, (s, a) => {
        if (a.payload) {
          s.status = 'authenticated';
          s.user = a.payload;
        } else lost(s);
      })
      .addMatcher(session.matchRejected, (s, a) => {
        // condition — запрос не пошёл, потому что такой уже в полёте; это не ошибка.
        if (!a.meta.condition) lost(s);
      })
      .addMatcher(isAnyOf(login.matchFulfilled, register.matchFulfilled, updateMe.matchFulfilled), received)
      // Выходим локально в любом случае — даже если сервер не ответил.
      .addMatcher(isAnyOf(logout.matchFulfilled, logout.matchRejected), lost)
      // Завершили сеанс этого браузера — это выход.
      .addMatcher(revokeDevice.matchFulfilled, (s, a) => {
        if (a.meta.arg.originalArgs.current) lost(s);
      }),
});

export const selectStatus = (s: RootState) => s.session.status;
export const selectUser = (s: RootState) => s.session.user;
export const selectRole = (s: RootState): Role | null => s.session.user?.role ?? null;
export const selectIsAuthenticated = (s: RootState) => s.session.status === 'authenticated';

export function hasRole(role: Role | null, allowed: readonly Role[]): boolean {
  return role !== null && allowed.includes(role);
}
