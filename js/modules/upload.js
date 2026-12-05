/**
 * CAMPEESHO Cloudinary Image Upload
 * Uses unsigned upload preset (safe for frontend)
 */

import { cloudinaryConfig } from '../firebase-config.js';
import { showToast } from './utils.js';

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

/**
 * Validate a file before upload
 */
export function validateImage(file) {
  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new Error('Only JPEG, PNG, WebP and GIF images are allowed.');
  }
  if (file.size > MAX_FILE_SIZE) {
    throw new Error('Image must be smaller than 5 MB.');
  }
  return true;
}

/**
 * Upload a single image to Cloudinary
 * @returns {Promise<{url: string, publicId: string}>}
 */
export async function uploadImage(file, onProgress) {
  validateImage(file);

  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', cloudinaryConfig.uploadPreset);
  formData.append('folder', cloudinaryConfig.folder);

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `https://api.cloudinary.com/v1_1/${cloudinaryConfig.cloudName}/image/upload`);

    xhr.upload.addEventListener('progress', (e) => {
      if (e.lengthComputable && onProgress) {
        onProgress(Math.round((e.loaded / e.total) * 100));
      }
    });

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        const res = JSON.parse(xhr.responseText);
        resolve({
          url: res.secure_url,
          publicId: res.public_id,
          width: res.width,
          height: res.height
        });
      } else {
        reject(new Error('Upload failed. Please try again.'));
      }
    };

    xhr.onerror = () => reject(new Error('Network error during upload.'));
    xhr.send(formData);
  });
}

/**
 * Upload multiple images with progress tracking
 */
export async function uploadMultipleImages(files, onFileProgress) {
  const results = [];
  for (let i = 0; i < files.length; i++) {
    const result = await uploadImage(files[i], (pct) => {
      if (onFileProgress) onFileProgress(i, pct, files.length);
    });
    results.push(result);
  }
  return results;
}

/**
 * Create image preview element
 */
export function createImagePreview(file, onRemove) {
  const url = URL.createObjectURL(file);
  const wrapper = document.createElement('div');
  wrapper.className = 'image-preview';
  wrapper.style.cssText = 'position:relative;width:100px;height:100px;border-radius:12px;overflow:hidden;flex-shrink:0;';
  
  wrapper.innerHTML = `
    <img src="${url}" style="width:100%;height:100%;object-fit:cover;">
    <button type="button" class="remove-img" style="position:absolute;top:4px;right:4px;width:24px;height:24px;border-radius:50%;background:rgba(0,0,0,0.6);color:white;display:flex;align-items:center;justify-content:center;font-size:14px;border:none;cursor:pointer;">×</button>
  `;
  
  wrapper.querySelector('.remove-img').addEventListener('click', () => {
    URL.revokeObjectURL(url);
    wrapper.remove();
    if (onRemove) onRemove(file);
  });
  
  return wrapper;
}
