/**
 * Replace {token} placeholders, e.g. t('Call {phone}', { phone: '98850 67198' }).
 *
 * The same helper lives in lib/i18n/index.ts, but that file reads cookies on
 * the server and cannot be pulled into a browser bundle. This copy has no
 * imports, so client components can use it.
 */
export function t(template: string, params?: Record<string, string | number>): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, key) =>
    key in params ? String(params[key]) : match
  );
}
