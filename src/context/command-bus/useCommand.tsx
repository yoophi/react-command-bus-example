import { useContext, useEffect, useCallback, useRef } from 'react';
import type { CommandMap, CommandType, Command } from './types';
import { CommandBusCtx } from './CommandBusCtx';

export const useCommand = <T extends CommandType>(type: T, handler: (p: CommandMap[T]) => void) => {
  const bus = useContext(CommandBusCtx);
  const handlerRef = useRef(handler);
  
  useEffect(() => {
    handlerRef.current = handler;
  }, [handler]);

  const stableHandler = useCallback((cmd: Command) => {
    if (cmd.type === type) {
      handlerRef.current(cmd.payload as CommandMap[T]);
    }
  }, [type]);

  useEffect(() => {
    if (!bus) return;
    return bus.subscribe(stableHandler);
  }, [bus, stableHandler]);
};
