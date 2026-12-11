import { describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { server } from '@/test/setup';
import { makeStore } from '@/app/store';
import { baseApi } from './baseApi';
import { errorText, isApiError } from './errors';

// Тестовые эндпоинты поверх того же baseApi: проверяем baseQuery целиком.
const testApi = baseApi.injectEndpoints({
  endpoints: (b) => ({
    ping: b.mutation<unknown, void>({ query: () => ({ url: '/ping', method: 'POST', body: {} }) }),
    getPing: b.query<unknown, Record<string, unknown>>({ query: (params) => ({ url: '/ping', params }) }),
    me: b.query<unknown, void>({ query: () => '/me' }),
  }),
});

describe('baseQuery RTK Query', () => {
  it('шлёт X-Plenka-Client на каждый запрос (CSRF-защита gateway)', async () => {
    let header: string | null = null;
    server.use(
      http.post('*/api/ping', ({ request }) => {
        header = request.headers.get('X-Plenka-Client');
        return HttpResponse.json({ ok: true });
      }),
    );
    await makeStore().dispatch(testApi.endpoints.ping.initiate());
    expect(header).toBe('netfox/1');
  });

  it('разбирает problem+json в ApiError: код, текст и ошибки полей', async () => {
    server.use(
      http.post('*/api/ping', () =>
        HttpResponse.json(
          {
            status: 422,
            code: 'invalid',
            title: 'Проверьте данные формы',
            errors: { email: 'Неверный email' },
          },
          { status: 422 },
        ),
      ),
    );
    const res = await makeStore().dispatch(testApi.endpoints.ping.initiate());
    expect(isApiError(res.error)).toBe(true);
    expect(res.error).toEqual({
      status: 422,
      code: 'invalid',
      message: 'Проверьте данные формы: Неверный email',
      fields: { email: 'Неверный email' },
    });
  });

  it('не-JSON ошибка и обрыв сети — понятный текст', async () => {
    server.use(http.post('*/api/ping', () => new HttpResponse('oops', { status: 500 })));
    const store = makeStore();
    const a = await store.dispatch(testApi.endpoints.ping.initiate());
    expect(a.error).toMatchObject({ status: 500, code: 'unknown' });
    server.use(http.post('*/api/ping', () => HttpResponse.error()));
    const b = await store.dispatch(testApi.endpoints.ping.initiate());
    expect(errorText(b.error)).toBe('Нет связи с сервером. Проверьте интернет');
  });

  it('query без пустых значений', async () => {
    let url = '';
    server.use(
      http.get('*/api/ping', ({ request }) => {
        url = request.url;
        return HttpResponse.json([]);
      }),
    );
    await makeStore().dispatch(
      testApi.endpoints.getPing.initiate({ q: 'a b', empty: '', no: undefined, off: false, n: 0 }),
    );
    expect(new URL(url).search).toBe('?q=a+b&n=0');
  });

  it('401 вне /auth — сессия потеряна', async () => {
    server.use(
      http.get('*/api/me', () =>
        HttpResponse.json({ status: 401, code: 'unauthenticated', title: 'Войдите' }, { status: 401 }),
      ),
    );
    const store = makeStore({ session: { status: 'authenticated', user: null } });
    await store.dispatch(testApi.endpoints.me.initiate());
    expect(store.getState().session.status).toBe('anonymous');
  });
});
