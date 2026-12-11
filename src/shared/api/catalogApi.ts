// catalog: витрина, карточка тайтла, жанры и админка каталога.
import { baseApi, enc } from './baseApi';
import type { Episode, Genre, Kind, Page, Title, TitleFields, TitleStatus } from './types';

export interface TitleQuery {
  q?: string;
  kind?: Kind | '';
  genre?: string;
  access?: '' | 'subscription' | 'purchase';
  sort?: '' | 'new' | 'year' | 'name';
  limit?: number;
}

export interface AdminTitleQuery {
  q: string;
  status: TitleStatus | '';
}

export interface EpisodeIn {
  id?: string;
  season: number;
  number: number;
  name: string;
  duration_sec: number;
  media?: string;
}

const LIST = { type: 'Title', id: 'LIST' } as const;
const one = (id: string) => ({ type: 'Title', id }) as const;

/** Keyset-пагинация: следующая страница — по next_cursor, пустой курсор — конец. */
const byCursor = {
  initialPageParam: '',
  getNextPageParam: (last: Page<Title>) => last.next_cursor || undefined,
};

export const catalogApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    titles: build.infiniteQuery<Page<Title>, TitleQuery, string>({
      infiniteQueryOptions: byCursor,
      query: ({ queryArg, pageParam }) => ({ url: '/titles', params: { ...queryArg, cursor: pageParam } }),
      providesTags: [LIST],
    }),
    title: build.query<Title, string>({
      query: (id) => `/titles/${enc(id)}`,
      providesTags: (_r, _e, id) => [one(id)],
    }),
    genres: build.query<Genre[], void>({
      query: () => '/genres',
      transformResponse: (r: { items: Genre[] }) => r.items,
    }),

    adminTitles: build.infiniteQuery<Page<Title>, AdminTitleQuery, string>({
      infiniteQueryOptions: byCursor,
      query: ({ queryArg, pageParam }) => ({
        url: '/admin/titles',
        params: { ...queryArg, cursor: pageParam, limit: 50 },
      }),
      providesTags: [LIST],
    }),
    // Каждое изменение несёт revision: если тайтл поправили в другой вкладке,
    // сервер ответит 409. Кэш сбрасывается только при успехе — иначе форма
    // перечитала бы новую ревизию и следующее «Сохранить» затёрло бы чужую правку.
    createTitle: build.mutation<Title, TitleFields>({
      query: (body) => ({ url: '/admin/titles', method: 'POST', body }),
      invalidatesTags: (_r, e) => (e ? [] : [LIST]),
    }),
    editTitle: build.mutation<Title, TitleFields & { id: string; revision: number }>({
      query: ({ id, ...body }) => ({ url: `/admin/titles/${enc(id)}`, method: 'PUT', body }),
      invalidatesTags: (_r, e, a) => (e ? [] : [one(a.id), LIST]),
    }),
    deleteTitle: build.mutation<null, string>({
      query: (id) => ({ url: `/admin/titles/${enc(id)}`, method: 'DELETE' }),
      invalidatesTags: (_r, e) => (e ? [] : [LIST]),
    }),
    publishTitle: build.mutation<Title, { id: string; revision: number }>({
      query: ({ id, revision }) => ({
        url: `/admin/titles/${enc(id)}/publish`,
        method: 'POST',
        body: { revision },
      }),
      invalidatesTags: (_r, e, a) => (e ? [] : [one(a.id), LIST]),
    }),
    withdrawTitle: build.mutation<Title, { id: string; revision: number; reason: string }>({
      query: ({ id, ...body }) => ({ url: `/admin/titles/${enc(id)}/withdraw`, method: 'POST', body }),
      invalidatesTags: (_r, e, a) => (e ? [] : [one(a.id), LIST]),
    }),
    /** Серии меняют список и ревизию тайтла — тайтл перечитывается. */
    saveEpisode: build.mutation<Episode, { titleId: string; ep: EpisodeIn }>({
      query: ({ titleId, ep }) => ({
        url: `/admin/titles/${enc(titleId)}/episodes`,
        method: 'PUT',
        body: ep,
      }),
      invalidatesTags: (_r, e, a) => (e ? [] : [one(a.titleId)]),
    }),
    deleteEpisode: build.mutation<null, { titleId: string; id: string }>({
      query: ({ titleId, id }) => ({
        url: `/admin/titles/${enc(titleId)}/episodes/${enc(id)}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_r, e, a) => (e ? [] : [one(a.titleId)]),
    }),
  }),
});

export const {
  useTitlesInfiniteQuery,
  useTitleQuery,
  useGenresQuery,
  useAdminTitlesInfiniteQuery,
  useCreateTitleMutation,
  useEditTitleMutation,
  useDeleteTitleMutation,
  usePublishTitleMutation,
  useWithdrawTitleMutation,
  useSaveEpisodeMutation,
  useDeleteEpisodeMutation,
} = catalogApi;
