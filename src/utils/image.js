// Compression des captures d'écran avant stockage local et insertion dans le PDF.
// Les images sont redimensionnées puis converties en JPEG pour limiter le poids
// (localStorage ≈ 5 Mo) tout en restant lisibles à l'impression.

const MAX_DIMENSION = 1600;
const JPEG_QUALITY = 0.82;

function readAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Lecture du fichier impossible.'));
    reader.readAsDataURL(file);
  });
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Image illisible ou format non pris en charge.'));
    image.src = src;
  });
}

/**
 * @returns {Promise<{dataUrl: string, width: number, height: number, mime: string, name: string, size: number}>}
 */
export async function compressImage(file, { maxDimension = MAX_DIMENSION, quality = JPEG_QUALITY } = {}) {
  if (!file.type.startsWith('image/')) {
    throw new Error('Seules les images sont acceptées (PNG, JPEG, WebP…).');
  }

  const source = await readAsDataUrl(file);
  const image = await loadImage(source);

  const scale = Math.min(1, maxDimension / Math.max(image.width, image.height));
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext('2d');
  // Fond blanc : évite un aplat noir si l'image d'origine a de la transparence.
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, width, height);
  context.drawImage(image, 0, 0, width, height);

  const dataUrl = canvas.toDataURL('image/jpeg', quality);

  return {
    dataUrl,
    width,
    height,
    mime: 'image/jpeg',
    name: file.name || 'capture.jpg',
    size: Math.round((dataUrl.length * 3) / 4),
  };
}
