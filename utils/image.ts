import { Config } from '../constants/config';

export const resolveImageUrl = (imageUrl?: string | null): string | undefined => {
  if (!imageUrl) return undefined;

  // Prevent double domains (e.g. if it already contains the backend URL somehow)
  // Or handle absolute URLs
  if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://') || imageUrl.startsWith('file:') || imageUrl.startsWith('blob:')) {
    return imageUrl;
  }

  // Ensure leading slash
  const path = imageUrl.startsWith('/') ? imageUrl : `/${imageUrl}`;

  // Prevent duplicate slashes when combining
  const baseUrl = Config.API_URL.endsWith('/') ? Config.API_URL.slice(0, -1) : Config.API_URL;
  
  // Prevent duplicate paths just in case (e.g., http://server:3001/uploads/uploads/...)
  // Though this shouldn't happen with the slash logic above, it's safe.
  
  const resolvedImageUrl = `${baseUrl}${path}`;
  console.log("Resolved complaint image URL:", resolvedImageUrl);
  return resolvedImageUrl;
};
