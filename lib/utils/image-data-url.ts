/** Split only the header. Matching a multi-megabyte photo with a capture can exhaust V8's stack. */
export function parseBase64DataUrl(url: string) {
  if (!url.startsWith("data:")) return null;
  const comma = url.indexOf(",");
  const suffix = ";base64";
  if (comma < 0 || comma === url.length - 1 || !url.startsWith(suffix, comma - suffix.length)) return null;
  const mimeType = url.slice(5, comma - suffix.length);
  return mimeType ? { mimeType, data: url.slice(comma + 1) } : null;
}
