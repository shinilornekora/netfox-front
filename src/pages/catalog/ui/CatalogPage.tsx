import { useMemo } from 'react';
import { selectRole } from '@/entities/session';
import { CatalogFilters, selectAppliedFilters } from '@/features/catalog-filters';
import { CatalogFeed } from '@/widgets/catalog-feed';
import { ContinueWatching } from '@/widgets/continue-watching';
import { errorText, useContinueWatchingQuery, useGenresQuery, useTitlesInfiniteQuery } from '@/shared/api';
import type { Title } from '@/shared/api/types';
import { useAppSelector } from '@/shared/lib/redux';

export const PAGE_SIZE = 12;

/** Тайтл мог сместиться между страницами (опубликовали новый) — без дублей. */
function unique(pages: { items: Title[] }[] | undefined): Title[] {
  const seen = new Set<string>();
  return (pages ?? []).flatMap((p) => p.items).filter((t) => !seen.has(t.id) && Boolean(seen.add(t.id)));
}

/** Витрина: «Продолжить просмотр» (зрителю), фильтры и лента с догрузкой («Показать ещё»). */
export default function CatalogPage() {
  const role = useAppSelector(selectRole);
  const filters = useAppSelector(selectAppliedFilters);
  const feed = useTitlesInfiniteQuery({ ...filters, limit: PAGE_SIZE });
  const { data: genres } = useGenresQuery();
  const { data: cont } = useContinueWatchingQuery(undefined, { skip: role !== 'viewer' });
  const items = useMemo(() => unique(feed.data?.pages), [feed.data]);
  const withTitles = useMemo(() => (genres ?? []).filter((g) => g.count > 0), [genres]);

  return (
    <div className="page stack">
      <div>
        <h1>Кино, которое пережило век</h1>
        <p className="muted">Классика немого кино по подписке или навсегда — в один клик.</p>
      </div>

      {role === 'viewer' && <ContinueWatching items={cont ?? []} />}

      <CatalogFilters genres={withTitles} />

      <CatalogFeed
        view={{
          items,
          pending: feed.isFetching && !feed.isFetchingNextPage,
          morePending: feed.isFetchingNextPage,
          error: errorText(feed.error),
          hasMore: feed.hasNextPage,
        }}
        onMore={() => void feed.fetchNextPage()}
      />
    </div>
  );
}
