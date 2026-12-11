import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import { isApiError } from '@/shared/api';

/**
 * Ошибки полей из ответа сервера (Problem.errors) — в react-hook-form:
 * подсвечиваются у своих полей так же, как клиентская валидация.
 * Поля, которых нет в форме (known), пропускаются — их текст уже в общем сообщении.
 */
export function applyServerErrors<T extends FieldValues>(
  e: unknown,
  setError: UseFormSetError<T>,
  known: readonly Path<T>[],
): void {
  if (!isApiError(e)) return;
  for (const name of known) {
    const message = e.fields[name];
    if (message) setError(name, { type: 'server', message });
  }
}
