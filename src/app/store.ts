import { configureStore, type Middleware, type ThunkAction, type UnknownAction } from '@reduxjs/toolkit';
import { api } from '../api/api.ts';
import historyReducer from '../features/history/historySlice.js';
import uiReducer from '../features/notifications/uiSlice.js';

export function createStore(extraMiddleware: Middleware[] = []) {
  return configureStore({
    reducer: { [api.reducerPath]: api.reducer, history: historyReducer, ui: uiReducer },
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware().concat(api.middleware, ...extraMiddleware),
  });
}

export const store = createStore();
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
export type AppThunk<Result = void> = ThunkAction<Result, RootState, unknown, UnknownAction>;
