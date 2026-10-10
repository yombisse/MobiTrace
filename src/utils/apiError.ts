import { ApiErrorWithMeta } from '../api/types';

export function extractApiError(error: any): {
  status: number;
  message: string;
  errors?: Record<string, string[]>;
  meta?: any;
} {
  if (!error?.response) {
    return {
      status: 0,
      message: error?.message || 'Erreur inconnue',
    };
  }

  const response = error.response;
  const data = response.data;

  return {
    status: response.status,
    message: data?.message || 'Une erreur est survenue.',
    errors: data?.errors,
    meta: data?.meta,
  };
}

export function getDisplayErrorMessage(error: any): string {
  const { message, errors, meta } = extractApiError(error);

  // Priorité : meta.error, puis premier message de errors, puis message
  if (meta?.error) {
    return meta.error;
  }

  if (errors && Object.keys(errors).length > 0) {
    const firstField = Object.keys(errors)[0];
    const firstError = errors[firstField];
    if (Array.isArray(firstError) && firstError.length > 0) {
      return firstError[0];
    }
  }

  return message;
}
