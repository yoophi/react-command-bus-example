import { useContext } from 'react';
import { CommandBusCtx } from './CommandBusCtx';

export const usePublishCommand = () => {
  const bus = useContext(CommandBusCtx);
  if (!bus) throw new Error('usePublishCommand must be used within CommandBusProvider');
  return bus.publish;
};