import { useCallback, useEffect, useState } from 'react';
import { api, apiMessage, responseRows } from './api.js';

export default function usePagedList(path) {
  const startPage = Math.max(1, Number(new URLSearchParams(window.location.search).get('page')) || 1);
  const [page, setPage] = useState(startPage);
  const [reloadKey, setReloadKey] = useState(0);
  const [state, setState] = useState({ data: [], meta: null, loading: true, error: '' });

  const reload = useCallback((nextPage = page) => {
    if (nextPage === page) setReloadKey((value) => value + 1);
    else setPage(nextPage);
  }, [page]);

  useEffect(() => {
    let current = true;
    setState((value) => ({ ...value, loading: true, error: '' }));
    api(`${path}?page=${page}`)
      .then((response) => {
        if (current) setState({ data: responseRows(response), meta: response, loading: false, error: '' });
      })
      .catch((error) => {
        if (current) setState({ data: [], meta: null, loading: false, error: apiMessage(error) });
      });
    return () => { current = false; };
  }, [path, page, reloadKey]);

  return { ...state, page, reload };
}
