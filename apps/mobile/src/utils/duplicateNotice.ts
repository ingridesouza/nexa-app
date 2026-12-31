import { isAxiosError } from 'axios';

/** The server's words when what is being typed seems to be here already. */
export function duplicateNotice(error: unknown): string {
  if (isAxiosError(error) && error.response?.data?.code === 'possible_duplicate') {
    return String(error.response.data.detail);
  }
  return '';
}
