import { describe, expect, it } from 'vitest';
import { EMAIL_RE, passwordRules, todayIso, validateBirthDate, validateCard } from './validation';

const now = new Date(2026, 11, 11); // 11 декабря 2026

describe('валидация форм', () => {
  it('email без @ или домена не проходит', () => {
    expect(EMAIL_RE.test('anna@example.com')).toBe(true);
    expect(EMAIL_RE.test('anna.example.com')).toBe(false);
    expect(EMAIL_RE.test('anna@example')).toBe(false);
  });

  it('пароль: и буквы, и цифры', () => {
    expect(passwordRules.validate('password123')).toBe(true);
    expect(passwordRules.validate('пароль12345')).toBe(true);
    expect(passwordRules.validate('1234567890')).toBe('В пароле нужны и буквы, и цифры');
  });

  it('дата рождения: нельзя завтра, можно сегодня и пусто', () => {
    expect(todayIso(now)).toBe('2026-12-11');
    expect(validateBirthDate('2026-12-12', now)).toBe('Дата рождения не может быть в будущем');
    expect(validateBirthDate('2026-12-11', now)).toBe(true);
    expect(validateBirthDate('1990-03-03', now)).toBe(true);
    expect(validateBirthDate('', now)).toBe(true);
    expect(validateBirthDate('1850-01-01', now)).toBe('Проверьте год рождения');
  });

  it('номер карты — 16–19 цифр, пробелы не считаются', () => {
    expect(validateCard('4242 4242 4242 4242')).toBe(true);
    expect(validateCard('4242 4242')).toBe('Номер карты — от 16 до 19 цифр');
  });
});
