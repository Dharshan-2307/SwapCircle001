'use client';

import { FirebaseStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';

/**
 * Uploads an image file to a specified path in Firebase Storage and returns the public URL.
 * @param storage The FirebaseStorage instance.
 * @param file The image file to upload.
 * @param path The desired path in the storage bucket (e.g., 'profile-pictures/user-id.jpg').
 * @returns A promise that resolves with the public download URL of the uploaded image.
 */
export async function uploadImageAndGetURL(storage: FirebaseStorage, file: File, path: string): Promise<string> {
    try {
        if (!file) {
            throw new Error("No file provided for upload.");
        }

        // Create a storage reference
        const storageRef = ref(storage, path);

        // 'file' comes from the Blob or File API
        const snapshot = await uploadBytes(storageRef, file);
        
        // Get the download URL
        const downloadURL = await getDownloadURL(snapshot.ref);
        
        console.log('File available at', downloadURL);
        return downloadURL;

    } catch (error) {
        console.error("Error uploading image to Firebase Storage:", error);
        // Re-throw the error to be handled by the caller
        throw error;
    }
}
