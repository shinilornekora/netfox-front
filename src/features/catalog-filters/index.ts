// Публичный API фичи «Фильтры витрины».
export { CatalogFilters } from './ui/CatalogFilters';
export {
  catalogFiltersSlice,
  filterChanged,
  filtersApplied,
  filtersCleared,
  initialFilters,
  selectAppliedFilters,
  selectFilters,
} from './model';
export type { Filters, CatalogFiltersState } from './model';
