export type CommandMap = {
  LOG: { message: string };
  REFRESH: never;
};

export type CommandType = keyof CommandMap;
export type Command<T extends CommandType = CommandType> = { type: T; payload: CommandMap[T]; id?: string };
export type Subscriber = <T extends CommandType>(cmd: Command<T>) => void;
export type Bus = {
  publish: <T extends CommandType>(
    type: T,
    ...args: CommandMap[T] extends never ? [] : [payload: CommandMap[T]]
  ) => void;
  subscribe: (fn: Subscriber) => () => void;
};
