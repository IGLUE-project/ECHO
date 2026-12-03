/**
 * Resolve an image path for display.
 *
 * Three kinds reach this function:
 *   an absolute URL          used as it is — the rooms' own media is served
 *                            from the site that already hosts it
 *   "media/<name>.webp"      a file inside the loaded content bundle, i.e. an
 *                            image the room's author uploaded; it lives under
 *                            content/, not beside index.html
 *   anything else            the build's own files, under its base URL
 */
import { bundlePath } from '../content/external.js';

export const assetPath = (path) => {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:')) {
    return path;
  }
  const cleanPath = path.startsWith('/') ? path.slice(1) : path;
  return bundlePath(cleanPath) ?? `${import.meta.env?.BASE_URL ?? '/'}${cleanPath}`;
};
