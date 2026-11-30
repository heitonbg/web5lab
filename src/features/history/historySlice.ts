import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { RootState } from '../../app/store.ts';
import type { Command } from './commands.ts';

type HistoryState = { past: Command[]; future: Command[]; pending: boolean };
const initialState: HistoryState = { past: [], future: [], pending: false };

const history = createSlice({
  name: 'history',
  initialState,
  reducers: {
    pendingChanged(state, { payload }: PayloadAction<boolean>) {
      state.pending = payload;
    },
    recorded(state, { payload }: PayloadAction<Command>) {
      state.past.push(payload);
      if (state.past.length > 50) state.past.shift();
      state.future = [];
    },
    undone(state) {
      const entry = state.past.pop();
      if (entry) state.future.push(entry);
    },
    redone(state) {
      const entry = state.future.pop();
      if (entry) state.past.push(entry);
    },
    listRemoved(state, { payload }: PayloadAction<string>) {
      state.past = state.past.filter((command) => command.listId !== payload);
      state.future = state.future.filter((command) => command.listId !== payload);
    },
  },
});

export const { pendingChanged, recorded, undone, redone, listRemoved } = history.actions;
export const selectPending = (state: RootState) => state.history.pending;
export const selectUndo = (state: RootState) => state.history.past.at(-1);
export const selectRedo = (state: RootState) => state.history.future.at(-1);
export default history.reducer;
