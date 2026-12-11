// identity: сессия, вход и регистрация, профиль, пароль, устройства.
import { baseApi, enc, USER_TAGS } from './baseApi';
import type { Device, User } from './types';

export interface Credentials {
  email: string;
  password: string;
}

export interface RegisterIn extends Credentials {
  display_name: string;
  birth_date: string;
}

export interface ProfileIn {
  display_name: string;
  birth_date: string;
  revision: number;
}

export interface PasswordIn {
  current_password: string;
  new_password: string;
}

export const identityApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    /** GET /auth/session отвечает 200 и для гостя ({user: null}) — гость не ошибка. */
    session: build.query<User | null, void>({
      query: () => '/auth/session',
      transformResponse: (r: { user: User | null }) => r.user,
    }),
    login: build.mutation<User, Credentials>({
      query: (body) => ({ url: '/auth/login', method: 'POST', body }),
      invalidatesTags: [...USER_TAGS],
    }),
    register: build.mutation<User, RegisterIn>({
      query: (body) => ({ url: '/auth/register', method: 'POST', body }),
      invalidatesTags: [...USER_TAGS],
    }),
    logout: build.mutation<null, void>({
      query: () => ({ url: '/auth/logout', method: 'POST' }),
      invalidatesTags: [...USER_TAGS],
    }),
    updateMe: build.mutation<User, ProfileIn>({
      query: (body) => ({ url: '/me', method: 'PATCH', body }),
    }),
    /** После смены пароля остальные устройства выходят из аккаунта (это делает сервер). */
    changePassword: build.mutation<null, PasswordIn>({
      query: (body) => ({ url: '/me/password', method: 'POST', body }),
      invalidatesTags: ['Devices'],
    }),
    devices: build.query<Device[], void>({
      query: () => '/me/devices',
      transformResponse: (r: { items: Device[] }) => r.items,
      providesTags: ['Devices'],
    }),
    /** current — это сеанс этого браузера: его завершение — выход (см. entities/session). */
    revokeDevice: build.mutation<null, { id: string; current: boolean }>({
      query: ({ id }) => ({ url: `/me/devices/${enc(id)}`, method: 'DELETE' }),
      invalidatesTags: ['Devices'],
    }),
  }),
});

export const {
  useSessionQuery,
  useLoginMutation,
  useRegisterMutation,
  useLogoutMutation,
  useUpdateMeMutation,
  useChangePasswordMutation,
  useDevicesQuery,
  useRevokeDeviceMutation,
} = identityApi;
