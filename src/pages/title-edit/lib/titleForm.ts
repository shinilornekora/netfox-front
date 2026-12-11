// Значения формы тайтла и перевод в тело запроса: в форме длительность — в минутах,
// цена — в рублях, а API ждёт секунды и копейки.
import type { Kind, Title, TitleFields } from '@/shared/api/types';

export interface TitleFormValues {
  kind: Kind;
  name: string;
  original_name: string;
  year: number;
  age_rating: number;
  minutes: number;
  price_rub: number;
  poster_hue: number;
  in_subscription: boolean;
  description: string;
  genres: string[];
}

export const emptyForm = (now: Date = new Date()): TitleFormValues => ({
  kind: 'film',
  name: '',
  original_name: '',
  year: now.getFullYear(),
  age_rating: 0,
  minutes: 90,
  price_rub: 0,
  poster_hue: 200,
  in_subscription: true,
  description: '',
  genres: [],
});

export function formOf(t: Title): TitleFormValues {
  return {
    kind: t.kind,
    name: t.name,
    original_name: t.original_name,
    year: t.year,
    age_rating: t.age_rating,
    minutes: Math.round(t.duration_sec / 60),
    price_rub: t.price_kopecks / 100,
    poster_hue: t.poster_hue,
    in_subscription: t.in_subscription,
    description: t.description,
    genres: t.genres,
  };
}

/** У сериала нет своей длительности и цены покупки: продаётся только по подписке. */
export function fieldsOf(v: TitleFormValues, media = ''): TitleFields {
  const film = v.kind === 'film';
  return {
    kind: v.kind,
    name: v.name.trim(),
    original_name: v.original_name.trim(),
    year: v.year,
    description: v.description.trim(),
    age_rating: v.age_rating,
    genres: v.genres,
    duration_sec: v.minutes * 60,
    in_subscription: v.in_subscription,
    price_kopecks: film ? Math.round(v.price_rub * 100) : 0,
    poster_hue: v.poster_hue,
    media,
  };
}

/** Имя поля в ответе сервера (Problem.errors) → поле формы. */
export const SERVER_FIELDS: Record<string, keyof TitleFormValues> = {
  name: 'name',
  year: 'year',
  description: 'description',
  genres: 'genres',
  age_rating: 'age_rating',
  duration_sec: 'minutes',
  price_kopecks: 'price_rub',
};
