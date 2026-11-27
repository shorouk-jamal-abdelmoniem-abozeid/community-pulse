/** Supabase errors are plain objects ({ code, message, details, hint }), not Error instances. */
function read(err: unknown): { code: string; message: string } {
  if (err && typeof err === 'object') {
    const { code, message } = err as { code?: unknown; message?: unknown };
    return { code: typeof code === 'string' ? code : '', message: typeof message === 'string' ? message : '' };
  }
  return { code: '', message: String(err) };
}

/** Technical one-line description (shown only in development builds, and logged to the console). */
export function errorDetail(err: unknown): string {
  const { code, message } = read(err);
  return code ? `${code}: ${message}` : message;
}

/** Translation key (namespace "needs") for a friendly message. */
export function errorKey(err: unknown): string {
  const { code, message } = read(err);
  if (code === 'CP_NOT_EDITABLE') return 'errors.notEditable'; // update / delete changed 0 rows (Stage 2B)
  if (code === 'CP_IMAGE_UPLOAD') return 'errors.imageUploadEdit'; // new photo could not be uploaded while editing
  if (code === '42501') return 'errors.permission'; // missing GRANT or an RLS policy rejected the request
  if (code === '23503') return 'errors.profileMissing'; // created_by has no matching profile row
  if (code === '23514' || code === '22P02') return 'errors.invalidData'; // CHECK constraint / bad uuid
  if (/failed to fetch|network/i.test(message)) return 'errors.network';
  return 'errors.generic';
}
