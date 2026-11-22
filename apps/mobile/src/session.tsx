import { createContext, useContext, useState, type PropsWithChildren } from 'react';

type Session = { email: string; token: string };
const SessionContext = createContext<{ session: Session | null; setSession: (session: Session | null) => void }>({
  session: null, setSession: () => {},
});

export function SessionProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<Session | null>(null);
  return <SessionContext.Provider value={{ session, setSession }}>{children}</SessionContext.Provider>;
}

export const useSession = () => useContext(SessionContext);
