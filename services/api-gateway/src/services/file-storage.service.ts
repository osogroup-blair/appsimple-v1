import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

// The root of the api-gateway service
const UPLOADS_DIR = path.join(process.cwd(), 'uploads');
const SCREENSHOTS_DIR = path.join(UPLOADS_DIR, 'screenshots');

// Ensure directories exist
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}
if (!fs.existsSync(SCREENSHOTS_DIR)) {
  fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });
}

export const FileStorageService = {
  /**
   * Saves a base64 encoded image to the local uploads directory.
   * @param base64Data The base64 string (can include the data:image/png;base64, prefix)
   * @param prefix Optional prefix for the filename (e.g., 'ticket_')
   * @returns The relative path to the saved file (e.g., '/uploads/screenshots/uuid.png')
   */
  saveBase64Image: async (base64Data: string, prefix: string = 'bug_'): Promise<string> => {
    try {
      // Strip off the data URL prefix if present
      const base64Image = base64Data.replace(/^data:image\/\w+;base64,/, '');
      
      const buffer = Buffer.from(base64Image, 'base64');
      
      const fileName = `${prefix}${crypto.randomUUID()}.png`;
      const filePath = path.join(SCREENSHOTS_DIR, fileName);
      
      await fs.promises.writeFile(filePath, buffer);
      
      // Return the public URL path
      return `/uploads/screenshots/${fileName}`;
    } catch (err) {
      console.error('[FileStorageService] Error saving base64 image:', err);
      throw new Error('Failed to save screenshot image');
    }
  },

  /**
   * Generates the absolute URL for a given relative upload path.
   * Useful when returning full URLs to the frontend.
   */
  getAbsoluteUrl: (relativePath: string, baseUrl: string): string => {
    return `${baseUrl.replace(/\/$/, '')}${/\/$/.test(relativePath) ? relativePath : relativePath.startsWith('/') ? relativePath : `/${relativePath}`}`;
  }
};
