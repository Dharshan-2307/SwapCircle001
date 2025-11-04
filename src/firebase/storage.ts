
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

      if (!response.ok) {
        // Handle non-2xx responses
        const errorData = await response.json().catch(() => ({})); // Catch if response is not JSON
        throw new Error(errorData.error?.message || `Upload failed with status: ${response.status}`);
      }

      const data = await response.json();

      if (data.success) {
        return {
          url: data.data.url,
          thumbUrl: data.data.thumb.url
        };
      } else {
        // This case might be redundant if response.ok is checked, but good for safety
        throw new Error(data.error?.message || 'Upload failed');
      }
    } catch (error: any) {
      // Catches network errors and errors thrown from the try block
      throw new Error(error.message || 'Failed to upload image due to a network or server error.');
    }
  }
  