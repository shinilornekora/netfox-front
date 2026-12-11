import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { errorText, useAdminTitlesInfiniteQuery, type AdminTitleQuery } from '@/shared/api';
import { RoutePath, pathTo } from '@/shared/constants';
import { formatDateTime, formatMoney, kindLabel, titleStatusLabel } from '@/shared/lib/format';
import { Alert, Badge, Button, Card, Empty, Select, Spinner, TextField } from '@/shared/ui';

const tone = { draft: 'info', published: 'ok', withdrawn: 'warn' } as const;
const initial: AdminTitleQuery = { q: '', status: '' };

/** Админский список тайтлов: фильтр по названию и статусу, по 50 строк, дальше — по next_cursor. */
export default function AdminTitlesPage() {
  // applied — аргумент запроса: список перезапрашивается, когда фильтр применён.
  const [applied, setApplied] = useState<AdminTitleQuery>(initial);
  const list = useAdminTitlesInfiniteQuery(applied);
  const items = list.data?.pages.flatMap((p) => p.items) ?? [];
  const { register, handleSubmit } = useForm<AdminTitleQuery>({ defaultValues: initial });
  const search = handleSubmit((v) => setApplied({ q: v.q.trim(), status: v.status }));
  const status = register('status');

  return (
    <div className="page stack">
      <div className="row-between">
        <h1>Каталог</h1>
        <Link to={RoutePath.titleNew} className="neu-btn primary">
          + Новый тайтл
        </Link>
      </div>
      <Card>
        <form className="form-grid" onSubmit={search} aria-label="Фильтр тайтлов">
          <TextField label="Название" {...register('q')} />
          <Select
            label="Статус"
            {...status}
            // Статус применяется сразу, без кнопки «Найти».
            onChange={(e) => void status.onChange(e).then(() => search())}
            options={[
              { value: '', label: 'Все' },
              { value: 'draft', label: titleStatusLabel.draft },
              { value: 'published', label: titleStatusLabel.published },
              { value: 'withdrawn', label: titleStatusLabel.withdrawn },
            ]}
          />
          <div className="row" style={{ alignSelf: 'end' }}>
            <Button type="submit" variant="primary">
              Найти
            </Button>
          </div>
        </form>
      </Card>
      {list.error && <Alert>{errorText(list.error)}</Alert>}
      {list.isLoading ? (
        <Spinner />
      ) : items.length === 0 ? (
        <Empty>Тайтлов не найдено</Empty>
      ) : (
        <div className="table-wrap">
          <table className="table" aria-label="Тайтлы">
            <thead>
              <tr>
                <th>Название</th>
                <th>Тип</th>
                <th>Доступ</th>
                <th>Статус</th>
                <th>Изменён</th>
              </tr>
            </thead>
            <tbody>
              {items.map((t) => (
                <tr key={t.id}>
                  <td data-label="Название">
                    <Link to={pathTo.titleEdit(t.id)}>{t.name}</Link> <span className="muted">{t.year}</span>
                  </td>
                  <td data-label="Тип">{kindLabel[t.kind]}</td>
                  <td data-label="Доступ">
                    {[t.in_subscription && 'подписка', t.price_kopecks > 0 && formatMoney(t.price_kopecks)]
                      .filter(Boolean)
                      .join(' · ') || '—'}
                  </td>
                  <td data-label="Статус">
                    <Badge tone={tone[t.status]}>{titleStatusLabel[t.status]}</Badge>
                  </td>
                  <td data-label="Изменён">{formatDateTime(t.updated_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {list.hasNextPage && (
        <div className="row" style={{ justifyContent: 'center' }}>
          <Button onClick={() => void list.fetchNextPage()} disabled={list.isFetchingNextPage}>
            Показать ещё
          </Button>
        </div>
      )}
    </div>
  );
}
