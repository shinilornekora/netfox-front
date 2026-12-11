// Правила валидации форм для react-hook-form (register(name, rules)).
// Сервер проверяет то же самое, но клиент не даёт отправить заведомо неверные данные
// и подсказывает у поля сразу.

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const emailRules = {
  required: 'Укажите email',
  pattern: { value: EMAIL_RE, message: 'Email должен быть вида name@example.com' },
};

export const passwordRules = {
  required: 'Придумайте пароль',
  minLength: { value: 10, message: 'Пароль — не короче 10 символов' },
  validate: (v: string) => (/\p{L}/u.test(v) && /\d/.test(v)) || 'В пароле нужны и буквы, и цифры',
};

export const displayNameRules = {
  required: 'Как к вам обращаться?',
  validate: (v: string) => v.trim().length >= 2 || 'Имя — от 2 символов',
  maxLength: { value: 60, message: 'Имя — не длиннее 60 символов' },
};

/** Сегодняшняя дата в формате YYYY-MM-DD по местному времени (для input type="date"). */
export function todayIso(now: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}

/** Дата рождения: необязательна, но не из будущего и не раньше 1900 года. */
export function validateBirthDate(v: string, now: Date = new Date()): true | string {
  if (!v) return true;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return 'Дата в формате ГГГГ-ММ-ДД';
  if (v > todayIso(now)) return 'Дата рождения не может быть в будущем';
  if (v < '1900-01-01') return 'Проверьте год рождения';
  return true;
}

/** Только цифры номера карты; карта — от 16 до 19 цифр. */
export function validateCard(v: string): true | string {
  const digits = v.replace(/\D/g, '');
  return (digits.length >= 16 && digits.length <= 19) || 'Номер карты — от 16 до 19 цифр';
}

/** Первые кинопоказы — 1895 год; «ближайшие годы» — анонсы на 3 года вперёд (как на сервере). */
export const MIN_YEAR = 1895;
export const maxYear = (now: Date = new Date()) => now.getFullYear() + 3;
