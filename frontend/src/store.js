import { configureStore, createSlice } from '@reduxjs/toolkit';
import { useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';

const userSlice = createSlice({
  name: 'user',
  initialState: { user: null, loading: true },
  reducers: {
    setUser(state, action) { state.user = action.payload; },
    setUserLoading(state, action) { state.loading = action.payload; },
  },
});

export const { setUser, setUserLoading } = userSlice.actions;

const adminSlice = createSlice({
  name: 'admin',
  initialState: { searchTerm: '', message: '' },
  reducers: {
    setSearchTerm(state, action) { state.searchTerm = action.payload; },
    setAdminMessage(state, action) { state.message = action.payload; },
  },
});

export const { setSearchTerm, setAdminMessage } = adminSlice.actions;
export const store = configureStore({ reducer: { user: userSlice.reducer, admin: adminSlice.reducer } });

export function useAdminUi() {
  const dispatch = useDispatch();
  const searchTerm = useSelector((state) => state.admin.searchTerm);
  const message = useSelector((state) => state.admin.message);
  const updateSearch = useCallback((value) => dispatch(setSearchTerm(value)), [dispatch]);
  const updateMessage = useCallback((value) => dispatch(setAdminMessage(value)), [dispatch]);
  return {
    searchTerm,
    message,
    setSearchTerm: updateSearch,
    setMessage: updateMessage,
  };
}
