// playback: старт просмотра, прогресс, «Продолжить просмотр», история и «Смотреть позже».
import { baseApi, enc } from './baseApi';
import type { HistoryPage, Progress, StartResult, WatchItem, WithTitle } from './types';

export interface ProgressIn {
  title_id: string;
  episode_id?: string;
  position_sec: number;
  duration_sec: number;
  client_ms: number;
}

export interface TitleViewerState {
  progress: Progress | null;
  in_watchlist: boolean;
}

export const playbackApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    /** Проверка прав и возраста на сервере, ссылка на поток и место, с которого продолжить. */
    start: build.query<StartResult, { id: string; ep?: string }>({
      query: ({ id, ep }) => ({
        url: '/playback/start',
        method: 'POST',
        body: { title_id: id, episode_id: ep },
      }),
      keepUnusedDataFor: 0,
    }),
    /** Прогресс монотонен по client_ms: устаревший пинг с другого устройства сервер не применит. */
    saveProgress: build.mutation<{ applied: boolean }, ProgressIn>({
      query: (body) => ({ url: '/playback/progress', method: 'PUT', body }),
      invalidatesTags: (_r, e, a) =>
        e ? [] : ['Continue', 'History', { type: 'TitleState', id: a.title_id }],
    }),
    titleState: build.query<TitleViewerState, string>({
      query: (id) => `/playback/titles/${enc(id)}`,
      providesTags: (_r, _e, id) => [{ type: 'TitleState', id }],
    }),
    continueWatching: build.query<WithTitle<Progress>[], void>({
      query: () => '/playback/continue',
      transformResponse: (r: { items: WithTitle<Progress>[] }) => r.items,
      providesTags: ['Continue'],
    }),
    /** История — keyset по (started_at, id). */
    history: build.infiniteQuery<HistoryPage, void, HistoryPage['next']>({
      infiniteQueryOptions: {
        initialPageParam: {},
        getNextPageParam: (last) => (last.next.before ? last.next : undefined),
      },
      query: ({ pageParam }) => ({ url: '/playback/history', params: pageParam }),
      providesTags: ['History'],
    }),
    watchlist: build.query<WithTitle<WatchItem>[], void>({
      query: () => '/playback/watchlist',
      transformResponse: (r: { items: WithTitle<WatchItem>[] }) => r.items,
      providesTags: ['Watchlist'],
    }),
    /**
     * «Смотреть позже»: оптимистичное обновление — звёздочка и список меняются
     * сразу, а если сервер ответил ошибкой, правка кэша откатывается (undo).
     */
    setWatch: build.mutation<null, { id: string; on: boolean }>({
      query: ({ id, on }) => ({ url: `/playback/watchlist/${enc(id)}`, method: on ? 'PUT' : 'DELETE' }),
      async onQueryStarted({ id, on }, { dispatch, queryFulfilled }) {
        const patches = [
          dispatch(
            playbackApi.util.updateQueryData('titleState', id, (s) => {
              s.in_watchlist = on;
            }),
          ),
          dispatch(
            playbackApi.util.updateQueryData('watchlist', undefined, (items) =>
              on ? items : items.filter((i) => i.title_id !== id),
            ),
          ),
        ];
        try {
          await queryFulfilled;
        } catch {
          patches.forEach((p) => p.undo());
        }
      },
      invalidatesTags: (_r, e) => (e ? [] : ['Watchlist']),
    }),
  }),
});

export const {
  useStartQuery,
  useSaveProgressMutation,
  useTitleStateQuery,
  useContinueWatchingQuery,
  useHistoryInfiniteQuery,
  useWatchlistQuery,
  useSetWatchMutation,
} = playbackApi;
