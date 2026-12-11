// Фича «Фильтры витрины»: что ищем (название, тип, жанр, доступ) и как сортируем.
// draft — то, что сейчас в форме (строка поиска меняется на каждую букву),
// applied — то, по чему запрошена лента: это аргумент useTitlesInfiniteQuery на странице каталога.
import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { Kind } from '@/shared/api/types';
import type { RootState } from '@/shared/lib/redux';

export interface Filters {
  q: string;
  kind: Kind | '';
  genre: string;
  access: '' | 'subscription' | 'purchase';
  sort: '' | 'new' | 'year' | 'name';
}

export const initialFilters: Filters = { q: '', kind: '', genre: '', access: '', sort: '' };

export interface CatalogFiltersState {
  draft: Filters;
  applied: Filters;
}

const initialState: CatalogFiltersState = { draft: initialFilters, applied: initialFilters };

export const catalogFiltersSlice = createSlice({
  name: 'catalogFilters',
  initialState,
  reducers: {
    filterChanged(s, a: PayloadAction<Partial<Filters>>) {
      s.draft = { ...s.draft, ...a.payload };
    },
    /** Применить фильтры из формы; q можно передать явно (автопоиск по отложенной строке). */
    filtersApplied(s, a: PayloadAction<Partial<Filters> | undefined>) {
      s.applied = { ...s.draft, ...a.payload };
    },
    filtersCleared: () => initialState,
  },
});

export const { filterChanged, filtersApplied, filtersCleared } = catalogFiltersSlice.actions;
export const selectFilters = (s: RootState) => s.catalogFilters.draft;
export const selectAppliedFilters = (s: RootState) => s.catalogFilters.applied;
