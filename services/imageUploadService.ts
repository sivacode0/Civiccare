export const imageUploadService = {
  async uploadImage(imageUri: string): Promise<{ success: boolean; url: string }> {
    // Simulate API network upload delay
    await new Promise((res) => setTimeout(res, 1500));

    // Return the imageUri as local path or a simulated secure cloud link
    if (imageUri.startsWith('file://') || imageUri.startsWith('ph://')) {
      return {
        success: true,
        url: imageUri,
      };
    }

    return {
      success: true,
      url: 'https://images.unsplash.com/photo-1594434641242-f5353ee5c50a?w=600&auto=format&fit=crop&q=80',
    };
  }
};
