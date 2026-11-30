import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export type Notice = { kind: 'error' | 'success'; message: string; undoId?: string };
const initialState: { notice: Notice | null } = { notice: null };

const ui = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    notify(state, { payload }: PayloadAction<Notice>) {
      state.notice = payload;
    },
    dismiss(state) {
      state.notice = null;
    },
  },
});

export const { notify, dismiss } = ui.actions;
export default ui.reducer;
