import { useRef, useMemo } from 'react';
import { CommandBusCtx } from './CommandBusCtx';
import type { Subscriber, Bus, CommandMap } from './types';

export const CommandBusProvider = ({ children }: React.PropsWithChildren) => {
  const subsRef = useRef(new Set<Subscriber>());
  const bus = useMemo<Bus>(
    () => ({
      publish: (type, ...args) =>
        subsRef.current.forEach((fn) =>
          fn({ type, payload: args[0] as CommandMap[typeof type], id: crypto.randomUUID() })
        ),
      subscribe: (fn) => {
        subsRef.current.add(fn);
        return () => subsRef.current.delete(fn);
      },
    }),
    []
  );

  return <CommandBusCtx.Provider value={bus}>{children}</CommandBusCtx.Provider>;
};
