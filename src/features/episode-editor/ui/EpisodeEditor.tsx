import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useDeleteEpisodeMutation, useSaveEpisodeMutation } from '@/shared/api';
import type { Title } from '@/shared/api/types';
import { applyServerErrors } from '@/shared/lib/form';
import { formatDuration } from '@/shared/lib/format';
import { Button, Card, TextField } from '@/shared/ui';

interface EpisodeValues {
  season: number;
  number: number;
  name: string;
  minutes: number;
}

const positive = (what: string) => ({
  required: `Укажите ${what}`,
  min: { value: 1, message: `${what[0]!.toUpperCase()}${what.slice(1)} — от 1` },
  valueAsNumber: true as const,
});

/**
 * Список серий с удалением и форма новой серии (админ). Серии меняют список
 * и ревизию тайтла — тайтл перечитается сам (тег Title). onError — общий текст ошибки для страницы.
 */
export function EpisodeEditor({ title, onError }: { title: Title; onError: (e: unknown) => void }) {
  const [saveEpisode, { isLoading }] = useSaveEpisodeMutation();
  const [deleteEpisode] = useDeleteEpisodeMutation();
  const eps = title.episodes ?? [];
  const nextNo = (eps.at(-1)?.number ?? 0) + 1;
  const {
    register,
    handleSubmit,
    setValue,
    setError,
    formState: { errors },
  } = useForm<EpisodeValues>({ defaultValues: { season: 1, number: nextNo, name: '', minutes: 45 } });

  // Серия добавлена — номер следующей и пустое название.
  useEffect(() => {
    setValue('number', nextNo);
    setValue('name', '');
  }, [nextNo, setValue]);

  const onSubmit = (v: EpisodeValues) =>
    saveEpisode({
      titleId: title.id,
      ep: { season: v.season, number: v.number, name: v.name.trim(), duration_sec: v.minutes * 60 },
    })
      .unwrap()
      .catch((e: unknown) => {
        applyServerErrors(e, setError, ['number', 'name']);
        onError(e);
      });

  return (
    <Card as="section" className="stack">
      <h2>Серии ({eps.length})</h2>
      {eps.length > 0 && (
        <ul className="episodes" aria-label="Серии">
          {eps.map((e) => (
            <li key={e.id} className="neu-inset">
              <span>
                <b>
                  {e.season}×{String(e.number).padStart(2, '0')}
                </b>{' '}
                {e.name} <span className="muted">· {formatDuration(e.duration_sec)}</span>
              </span>
              <Button
                small
                variant="danger"
                aria-label={`Удалить серию ${e.name}`}
                onClick={() => deleteEpisode({ titleId: title.id, id: e.id }).unwrap().catch(onError)}
              >
                ✕
              </Button>
            </li>
          ))}
        </ul>
      )}
      <form className="form-grid" aria-label="Новая серия" onSubmit={handleSubmit(onSubmit)} noValidate>
        <TextField
          label="Сезон"
          type="number"
          min={1}
          {...register('season', positive('сезон'))}
          error={errors.season?.message}
        />
        <TextField
          label="Номер"
          type="number"
          min={1}
          {...register('number', positive('номер'))}
          error={errors.number?.message}
        />
        <TextField
          label="Название серии"
          {...register('name', {
            required: 'Укажите название серии',
            validate: (v) => v.trim().length > 0 || 'Укажите название серии',
            maxLength: { value: 200, message: 'Название — не длиннее 200 символов' },
          })}
          error={errors.name?.message}
        />
        <TextField
          label="Минут"
          type="number"
          min={1}
          {...register('minutes', positive('длительность'))}
          error={errors.minutes?.message}
        />
        <div className="row" style={{ alignSelf: 'end' }}>
          <Button type="submit" disabled={isLoading}>
            Добавить серию
          </Button>
        </div>
      </form>
    </Card>
  );
}
