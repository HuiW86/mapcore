export interface Logger {
  debug(msg: string, data?: unknown): void;
  warn(msg: string, data?: unknown): void;
  error(msg: string, error: unknown, context?: unknown): void;
}

export const consoleLogger: Logger = {
  debug: (msg, data) => console.debug(`[MapLib] ${msg}`, data ?? ""),
  warn: (msg, data) => console.warn(`[MapLib] ${msg}`, data ?? ""),
  error: (msg, err, ctx) => console.error(`[MapLib] ${msg}`, err, ctx ?? ""),
};

export const noopLogger: Logger = {
  debug: () => {},
  warn: () => {},
  error: () => {},
};
