import { TitleCard } from '@/entities/title';
import { WatchlistRemoveButton } from '@/features/watchlist-toggle';
import { errorText, useWatchlistQuery } from '@/shared/api';
import { Alert, Empty, Spinner } from '@/shared/ui';

/** «Смотреть позже»: список; «Убрать» убирает карточку сразу (оптимистичное обновление кэша). */
export default function WatchlistPage() {
  const { data: items, isLoading, error } = useWatchlistQuery();
  return (
    <div className="page stack">
      <h1>Смотреть позже</h1>
      {error && <Alert>{errorText(error)}</Alert>}
      {isLoading ? (
        <Spinner />
      ) : !items || items.length === 0 ? (
        <Empty>Список пуст — добавляйте фильмы звёздочкой на странице фильма</Empty>
      ) : (
        <div className="poster-grid">
          {items.map((i) => (
            <TitleCard
              key={i.title_id}
              title={i.title}
              footer={<WatchlistRemoveButton titleId={i.title_id} />}
            />
          ))}
        </div>
      )}
    </div>
  );
}
