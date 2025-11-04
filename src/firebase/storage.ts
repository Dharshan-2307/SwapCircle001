
export async function uploadImage(file: File): Promise<{ url: string; thumbUrl: string }> {
    const formData = new FormData();
    formData.append('image', file);

    const apiKey = process.env.NEXT_PUBLIC_IMGBB_API_KEY;

    if (!apiKey) {
      throw new Error('ImgBB API key is not configured');
    }

    try {
      const response = await fetch(`https://api.imgbb.com/1/upload?key=${apiKey}`, {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (data.success) {
        return {
          url: data.data.url,
          thumbUrl: data.data.thumb.url
        };
      } else {
        throw new Error(data.error?.message || 'Upload failed');
      }
    } catch (error) {
      throw new Error(`Failed to upload image: ${error.message}`);
    }
  }
  