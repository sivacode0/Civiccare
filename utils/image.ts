import { Config } from '../constants/config';

export const resolveImageUrl = (imageUrl?: string | null): string | undefined => {
  if (!imageUrl) return undefined;

  // 1. Data URLs (e.g. web base64 image captures)
  if (imageUrl.startsWith('data:')) {
    return imageUrl;
  }

  // 2. Local device files or blob URLs
  if (imageUrl.startsWith('file:') || imageUrl.startsWith('blob:')) {
    return imageUrl;
  }

  const baseUrl = Config.API_URL.endsWith('/') ? Config.API_URL.slice(0, -1) : Config.API_URL;

  // 3. Handle absolute HTTP / HTTPS URLs
  if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
    // If an image URL was stored with localhost:3001 or 127.0.0.1:3001, rewrite it to Config.API_URL
    // so physical Android/iOS devices on the LAN can reach the backend uploads
    if (imageUrl.includes('localhost:3001') || imageUrl.includes('127.0.0.1:3001')) {
      if (baseUrl && !baseUrl.includes('localhost') && !baseUrl.includes('127.0.0.1')) {
        return imageUrl.replace(/^https?:\/\/(localhost|127\.0\.0\.1):3001/, baseUrl);
      }
    }
    return imageUrl;
  }

  // 4. Relative paths (e.g. /uploads/filename.jpg)
  const path = imageUrl.startsWith('/') ? imageUrl : `/${imageUrl}`;
  const resolvedImageUrl = `${baseUrl}${path}`;
  return resolvedImageUrl;
};
