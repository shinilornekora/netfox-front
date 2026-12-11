import { skipToken } from '@reduxjs/toolkit/query';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Poster } from '@/entities/title';
import { EpisodeEditor } from '@/features/episode-editor';
import { ModerationBar } from '@/features/title-moderation';
import {
  errorText,
  isApiError,
  useCreateTitleMutation,
  useEditTitleMutation,
  useTitleQuery,
} from '@/shared/api';
import { RoutePath, pathTo, type IdParams } from '@/shared/constants';
import { MIN_YEAR, maxYear } from '@/shared/lib/form';
import { AGE_RATINGS, GENRES } from '@/shared/lib/genres';
import { Alert, Button, Card, Select, Spinner, TextArea, TextField } from '@/shared/ui';
import { SERVER_FIELDS, emptyForm, fieldsOf, formOf, type TitleFormValues } from '../lib/titleForm';

const num = (min: number, max: number, message: string) => ({
  valueAsNumber: true as const,
  validate: (v: number) => (Number.isFinite(v) && v >= min && v <= max) || message,
});

/**
 * Редактор тайтла (админ): карточка — форма страницы на react-hook-form,
 * модерация и серии — фичи. Каждое изменение несёт revision: если тайтл успели
 * поправить в другой вкладке, сервер ответит 409 и ничего не затрёт.
 */
export default function TitleEditPage() {
  const { id = null } = useParams<IdParams>();
  const navigate = useNavigate();
  const { data: title, error: loadError } = useTitleQuery(id ?? skipToken);
  const [createTitle, creating] = useCreateTitleMutation();
  const [editTitle, saving] = useEditTitleMutation();
  const [error, setErrorText] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    control,
    reset,
    setError,
    watch,
    formState: { errors },
  } = useForm<TitleFormValues>({ defaultValues: emptyForm() });

  // Тайтл загружен или перечитан (новая ревизия) — форма показывает его.
  useEffect(() => {
    if (title && title.id === id) reset(formOf(title));
    if (!id) reset(emptyForm());
  }, [title, id, reset]);

  const startAction = () => {
    setErrorText(null);
    setNotice(null);
  };
  /** Ошибка любого действия: общий текст сверху, ошибки полей — у полей формы. */
  const onError = (e: unknown) => {
    setErrorText(errorText(e));
    if (!isApiError(e)) return;
    for (const [key, message] of Object.entries(e.fields)) {
      const field = SERVER_FIELDS[key];
      if (field) setError(field, { type: 'server', message });
    }
  };

  if (loadError) return <Alert>{errorText(loadError)}</Alert>;
  if (id && (!title || title.id !== id)) return <Spinner />;

  const kind = watch('kind');
  const onSubmit = (v: TitleFormValues) => {
    startAction();
    const body = fieldsOf(v, title?.media ?? '');
    if (!title || !id) {
      createTitle(body)
        .unwrap()
        .then((t) => navigate(pathTo.titleEdit(t.id), { replace: true }))
        .catch(onError);
    } else {
      editTitle({ ...body, id: title.id, revision: title.revision })
        .unwrap()
        .then(() => setNotice('Сохранено'))
        .catch(onError);
    }
  };

  return (
    <div className="page stack">
      <div className="row-between">
        <h1>{id ? `Редактирование: ${title?.name}` : 'Новый тайтл'}</h1>
        <Link to={RoutePath.adminTitles} className="neu-btn small">
          ← К каталогу
        </Link>
      </div>
      {notice && <Alert tone="success">{notice}</Alert>}
      {error && <Alert>{error}</Alert>}

      {title && id && (
        <ModerationBar
          title={title}
          onDeleted={() => navigate(RoutePath.adminTitles)}
          onNotice={(text) => {
            startAction();
            setNotice(text);
          }}
          onError={(e) => {
            setNotice(null);
            onError(e);
          }}
        />
      )}

      <Card>
        <form className="stack" onSubmit={handleSubmit(onSubmit)} aria-label="Карточка тайтла" noValidate>
          <div className="title-hero">
            <Poster
              title={{
                name: watch('name'),
                age_rating: watch('age_rating'),
                poster_hue: watch('poster_hue'),
                poster_url: title?.poster_url,
              }}
              big
            />
            <div className="form-grid" style={{ flex: 1 }}>
              <Select
                label="Тип"
                disabled={Boolean(id)}
                {...register('kind')}
                options={[
                  { value: 'film', label: 'Фильм' },
                  { value: 'series', label: 'Сериал' },
                ]}
              />
              <TextField
                label="Название"
                {...register('name', {
                  validate: (v) => v.trim().length > 0 || 'Укажите название',
                  maxLength: { value: 200, message: 'Название — до 200 символов' },
                })}
                error={errors.name?.message}
              />
              <TextField label="Оригинальное название" {...register('original_name')} />
              <TextField
                label="Год"
                type="number"
                {...register('year', num(MIN_YEAR, maxYear(), 'Год — от 1895 до ближайших лет'))}
                error={errors.year?.message}
              />
              <Select
                label="Возраст"
                {...register('age_rating', { valueAsNumber: true })}
                options={AGE_RATINGS.map((a) => ({ value: String(a), label: `${a}+` }))}
                error={errors.age_rating?.message}
              />
              {kind === 'film' && (
                <TextField
                  label="Длительность, мин"
                  type="number"
                  min={1}
                  {...register('minutes', num(1, 360, 'Длительность — от 1 минуты до 6 часов'))}
                  error={errors.minutes?.message}
                />
              )}
              {kind === 'film' && (
                <TextField
                  label="Цена покупки, ₽ (0 — не продаётся)"
                  type="number"
                  min={0}
                  {...register('price_rub', {
                    valueAsNumber: true,
                    validate: (v) =>
                      v === 0 || (v >= 49 && v <= 100_000) || 'Цена — 0 или от 49 до 100 000 ₽',
                  })}
                  error={errors.price_rub?.message}
                />
              )}
              <TextField
                label="Цвет постера (0–359)"
                type="number"
                min={0}
                max={359}
                {...register('poster_hue', num(0, 359, 'Цвет — от 0 до 359'))}
                error={errors.poster_hue?.message}
              />
              <label className="row" style={{ alignSelf: 'end' }}>
                <input type="checkbox" {...register('in_subscription')} />
                Входит в подписку
              </label>
            </div>
          </div>
          <TextArea
            label="Описание"
            rows={4}
            {...register('description', {
              maxLength: { value: 2000, message: 'Описание — до 2000 символов' },
            })}
            error={errors.description?.message}
          />
          <Controller
            name="genres"
            control={control}
            rules={{ validate: (g) => g.length <= 4 || 'Не больше 4 жанров' }}
            render={({ field, fieldState }) => (
              <fieldset className="neu-inset" style={{ border: 0 }}>
                <legend className="muted" style={{ fontWeight: 700 }}>
                  Жанры
                </legend>
                <div className="chips">
                  {GENRES.map((g) => (
                    <Button
                      key={g}
                      small
                      aria-pressed={field.value.includes(g)}
                      onClick={() =>
                        field.onChange(
                          field.value.includes(g) ? field.value.filter((x) => x !== g) : [...field.value, g],
                        )
                      }
                    >
                      {g}
                    </Button>
                  ))}
                </div>
                {fieldState.error && <em className="error">{fieldState.error.message}</em>}
              </fieldset>
            )}
          />
          <div className="row">
            <Button type="submit" variant="primary" disabled={creating.isLoading || saving.isLoading}>
              {id ? 'Сохранить' : 'Создать черновик'}
            </Button>
          </div>
        </form>
      </Card>

      {title && id && title.kind === 'series' && (
        <EpisodeEditor
          title={title}
          onError={(e) => {
            setNotice(null);
            setErrorText(errorText(e));
          }}
        />
      )}
    </div>
  );
}
