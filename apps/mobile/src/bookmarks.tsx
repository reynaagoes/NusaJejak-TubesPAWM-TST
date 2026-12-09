import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useRef, useState, type PropsWithChildren } from 'react';

const storageKey = 'nusajejak.saved-destinations.v1';
type Bookmarks = { ids: string[]; status: 'loading' | 'ready' | 'unavailable'; toggle: (id: string) => Promise<void> };
const BookmarksContext = createContext<Bookmarks | null>(null);

export function BookmarksProvider({ children }: PropsWithChildren) {
  const [ids, setIds] = useState<string[]>([]);
  const [status, setStatus] = useState<Bookmarks['status']>('loading');
  const current = useRef<string[]>([]);
  const writes = useRef(Promise.resolve());

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(storageKey).then(value => {
      if (!active) return;
      const saved: unknown = JSON.parse(value ?? '[]');
      current.current = Array.isArray(saved) ? saved.filter((id): id is string => typeof id === 'string') : [];
      setIds(current.current);
      setStatus('ready');
    }).catch(() => { if (active) setStatus('unavailable'); });
    return () => { active = false; };
  }, []);

  function toggle(id: string) {
    const write = writes.current.then(async () => {
      const next = current.current.includes(id) ? current.current.filter(value => value !== id) : [...current.current, id];
      await AsyncStorage.setItem(storageKey, JSON.stringify(next));
      current.current = next;
      setIds(next);
    });
    writes.current = write.catch(() => {});
    return write;
  }

  return <BookmarksContext.Provider value={{ ids, status, toggle }}>{children}</BookmarksContext.Provider>;
}

export function useBookmarks() {
  const bookmarks = useContext(BookmarksContext);
  if (!bookmarks) throw new Error('BookmarksProvider diperlukan.');
  return bookmarks;
}
