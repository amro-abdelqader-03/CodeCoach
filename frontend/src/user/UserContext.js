import { useDispatch, useSelector } from 'react-redux';
import { setUser } from '../store.js';

export function useUser() {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.user.user);
  const loading = useSelector((state) => state.user.loading);
  return { user, loading, setUser: (nextUser) => dispatch(setUser(nextUser)) };
}
