/**
 * compressImage.js
 *
 * Shrinks a photo (data URL or File) to a small JPEG data URL so it fits
 * in localStorage (~5 MB total per site). ~640px wide at 0.7 quality is
 * usually 40–80 KB per photo.
 */

const MAX_SIDE = 640;
const QUALITY = 0.7;

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

export function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export async function compressImage(srcOrFile) {
  try {
    const src = typeof srcOrFile === 'string' ? srcOrFile : await fileToDataUrl(srcOrFile);
    const img = await loadImage(src);
    const scale = Math.min(1, MAX_SIDE / Math.max(img.width, img.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', QUALITY);
  } catch (err) {
    console.error('Could not process photo:', err);
    return null;
  }
}
