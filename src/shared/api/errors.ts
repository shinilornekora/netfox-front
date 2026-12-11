// Ошибка API в одном виде для всего приложения. Gateway Плёнки отвечает
// ошибками RFC 7807 (problem+json); RTK Query отдаёт их как FetchBaseQueryError,
// а здесь они превращаются в простой сериализуемый объект ApiError —
// его можно класть в Redux и показывать в форме (ошибки полей — в fields).
import type { FetchBaseQueryError } from '@reduxjs/toolkit/query';
import type { Problem } from './types';

export interface ApiError {
  status: number;
  code: string;
  /** Текст для человека: «Заголовок. Подробности: причины». */
  message: string;
  /** Ошибки по полям формы из Problem.errors. */
  fields: Record<string, string>;
}

function isProblem(b: unknown): b is Problem {
  return typeof b === 'object' && b !== null && 'code' in b && 'title' in b;
}

export function isApiError(e: unknown): e is ApiError {
  return (
    typeof e === 'object' && e !== null && 'status' in e && 'code' in e && 'message' in e && 'fields' in e
  );
}

/**
 * Текст ошибки: «Заголовок. Подробности». У 422 сервер кладёт причины
 * в errors по полям; не у каждого поля есть место в форме
 * (например, «Добавьте хотя бы одну серию» при публикации), поэтому
 * причины дописываются в сам текст.
 */
export function problemText(p: Problem): string {
  const base = p.detail ? `${p.title}. ${p.detail}` : p.title;
  const reasons = Object.values(p.errors ?? {});
  return reasons.length ? `${base}: ${reasons.join('; ')}` : base;
}

const plain = (status: number, code: string, message: string): ApiError => ({
  status,
  code,
  message,
  fields: {},
});

export function toApiError(e: FetchBaseQueryError): ApiError {
  switch (e.status) {
    case 'FETCH_ERROR':
      return plain(0, 'network', 'Нет связи с сервером. Проверьте интернет');
    case 'TIMEOUT_ERROR':
      return plain(0, 'timeout', 'Сервер долго не отвечает. Попробуйте ещё раз');
    case 'PARSING_ERROR':
      return plain(e.originalStatus, 'unknown', `Ошибка запроса (${e.originalStatus})`);
    case 'CUSTOM_ERROR':
      return plain(0, 'unknown', e.error);
    default:
      if (isProblem(e.data))
        return {
          status: e.status,
          code: e.data.code,
          message: problemText(e.data),
          fields: e.data.errors ?? {},
        };
      return plain(e.status, 'unknown', `Ошибка запроса (${e.status})`);
  }
}

/** Текст любой ошибки запроса (ApiError, SerializedError) или null, если ошибки нет. */
export function errorText(e: unknown): string | null {
  if (e === undefined || e === null) return null;
  if (isApiError(e)) return e.message;
  if (typeof e === 'object' && 'message' in e && typeof e.message === 'string') return e.message;
  return 'Неизвестная ошибка';
}
