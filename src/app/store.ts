// Redux-стор приложения. Данные с сервера живут в кэше RTK Query (baseApi):
// страницы и фичи берут их хуками useXxxQuery/useXxxMutation, а связи
// «после действия X перечитать Y» описаны тегами в shared/api.
// В слайсах остаётся только клиентское состояние: сессия, фильтры витрины
// и шаги оплаты. makeStore — фабрика: в тестах у каждого теста свой стор,
// как у отдельной вкладки браузера.
import { combineReducers, configureStore } from '@reduxjs/toolkit';
import { setupListeners } from '@reduxjs/toolkit/query';
import { sessionSlice } from '@/entities/session';
import { catalogFiltersSlice } from '@/features/catalog-filters';
import { checkoutSlice } from '@/features/checkout';
import { baseApi } from '@/shared/api';

export const rootReducer = combineReducers({
  [baseApi.reducerPath]: baseApi.reducer,
  [sessionSlice.reducerPath]: sessionSlice.reducer,
  [catalogFiltersSlice.reducerPath]: catalogFiltersSlice.reducer,
  [checkoutSlice.reducerPath]: checkoutSlice.reducer,
});

export type RootState = ReturnType<typeof rootReducer>;

export function makeStore(preloadedState?: Partial<RootState>) {
  const store = configureStore({
    reducer: rootReducer,
    preloadedState,
    middleware: (getDefault) => getDefault().concat(baseApi.middleware),
  });
  // Перезапрос при возврате на вкладку и восстановлении сети (refetchOnFocus/refetchOnReconnect).
  setupListeners(store.dispatch);
  return store;
}

export type AppStore = ReturnType<typeof makeStore>;
export type AppDispatch = AppStore['dispatch'];
