import { describe, expect, it } from 'vitest';
import { makeStore } from '@/app/store';
import { identityApi, sessionExpired } from '@/shared/api';
import { db, signIn } from '@/test/gateway';
import { selectRole, selectStatus, selectUser } from './model';

const { session, login, logout, register, revokeDevice } = identityApi.endpoints;

describe('модель сессии (слушает эндпоинты RTK Query)', () => {
  it('гость — не ошибка: /auth/session отвечает {user: null}', async () => {
    const store = makeStore();
    await store.dispatch(session.initiate());
    expect(selectStatus(store.getState())).toBe('anonymous');
    expect(selectUser(store.getState())).toBeNull();
  });

  it('восстанавливает сессию по cookie', async () => {
    signIn('u-admin');
    const store = makeStore();
    await store.dispatch(session.initiate());
    expect(selectStatus(store.getState())).toBe('authenticated');
    expect(selectRole(store.getState())).toBe('admin');
  });

  it('логин сохраняет пользователя', async () => {
    const store = makeStore();
    await store.dispatch(login.initiate({ email: 'anna@example.com', password: 'password123' }));
    expect(selectUser(store.getState())?.display_name).toBe('Анна Зрителева');
    expect(db.sessionDevice).not.toBeNull();
  });

  it('неверный пароль оставляет гостем, ошибка — простой объект ApiError', async () => {
    const store = makeStore({ session: { status: 'anonymous', user: null } });
    const res = await store.dispatch(login.initiate({ email: 'anna@example.com', password: 'nope' }));
    expect(res.error).toMatchObject({ status: 401, message: 'Неверный email или пароль' });
    expect(selectStatus(store.getState())).toBe('anonymous');
  });

  it('регистрация создаёт зрителя', async () => {
    const store = makeStore();
    await store.dispatch(
      register.initiate({
        email: 'new@example.com',
        password: 'password123',
        display_name: 'Новый',
        birth_date: '',
      }),
    );
    expect(selectRole(store.getState())).toBe('viewer');
  });

  it('выход очищает сессию', async () => {
    const store = makeStore();
    await store.dispatch(login.initiate({ email: 'admin@plenka.local', password: 'admin12345' }));
    await store.dispatch(logout.initiate());
    expect(selectStatus(store.getState())).toBe('anonymous');
    expect(selectUser(store.getState())).toBeNull();
    expect(db.sessionDevice).toBeNull();
  });

  it('401 на запросе и завершение своего сеанса — это выход', async () => {
    const store = makeStore();
    await store.dispatch(login.initiate({ email: 'anna@example.com', password: 'password123' }));
    store.dispatch(sessionExpired());
    expect(selectStatus(store.getState())).toBe('anonymous');

    await store.dispatch(login.initiate({ email: 'anna@example.com', password: 'password123' }));
    await store.dispatch(revokeDevice.initiate({ id: db.sessionDevice!, current: true }));
    expect(selectStatus(store.getState())).toBe('anonymous');
  });
});
