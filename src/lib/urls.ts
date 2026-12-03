/** Build paths for the current host, including the GitHub Pages project prefix. */
export function href(path: string): string {
  return import.meta.env.BASE_URL.replace(/\/$/, '') + '/' + path.replace(/^\/+/, '');
}
