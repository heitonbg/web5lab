export const INVALID_RESPONSE = 'Сервер вернул данные в неверном формате.';

export function errorMessage(error: unknown, fallback: string): string {
  if (typeof error !== 'object' || error === null || !('status' in error)) return fallback;

  switch (error.status) {
    case 'FETCH_ERROR':
    case 'TIMEOUT_ERROR':
      return 'Сервер недоступен.';
    case 'PARSING_ERROR':
      return INVALID_RESPONSE;
    case 'CUSTOM_ERROR':
      if ('error' in error && typeof error.error === 'string') return error.error;
      return fallback;
    default:
      return fallback;
  }
}
