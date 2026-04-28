/* eslint-disable no-console */
type Level = 'debug' | 'info' | 'warn' | 'error';

const isDev = import.meta.env.MODE !== 'production';
const STYLE: Record<Level, string> = {
  debug: 'color:#8a92a3',
  info: 'color:#a3e635',
  warn: 'color:#f59e0b',
  error: 'color:#ef4444;font-weight:bold',
};

function emit(level: Level, scope: string, args: unknown[]) {
  if (level === 'debug' && !isDev) return;
  const tag = `%c[ScreenCapture:${scope}]`;
  const fn = level === 'debug' ? console.debug : console[level];
  fn(tag, STYLE[level], ...args);
}

export function createLogger(scope: string) {
  return {
    debug: (...args: unknown[]) => emit('debug', scope, args),
    info: (...args: unknown[]) => emit('info', scope, args),
    warn: (...args: unknown[]) => emit('warn', scope, args),
    error: (...args: unknown[]) => emit('error', scope, args),
  };
}
