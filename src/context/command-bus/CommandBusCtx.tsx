import { createContext } from 'react';
import type { Bus } from './types';

export const CommandBusCtx = createContext<Bus | null>(null);