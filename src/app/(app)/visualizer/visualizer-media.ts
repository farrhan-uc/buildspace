import { transportLimit } from '@/lib/visualizer';

export const historyLimit = 9;

function canvasFor(element: CanvasImageSource, width: number, height: number, edge = Infinity) {
  if (width < 1 || height < 1) throw new Error('Empty image');
  const scale = Math.min(1, edge / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas unavailable');
  context.drawImage(element, 0, 0, canvas.width, canvas.height);
  return canvas;
}

function encode(canvas: HTMLCanvasElement, type: string, quality?: number) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('Image conversion failed')), type, quality);
  });
}

async function loadImage(url: string) {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
}

async function prepareSource(element: CanvasImageSource, width: number, height: number) {
  for (const [edge, quality] of [[1920, .9], [1600, .81], [1152, .75]]) {
    const canvas = canvasFor(element, width, height, edge);
    const blob = await encode(canvas, 'image/webp', quality);
    if (blob.size <= transportLimit) {
      return new File([blob], blob.type === 'image/webp' ? 'reference.webp' : 'reference.png', { type: blob.type });
    }
  }
  const fallback = await encode(canvasFor(element, width, height, 1152), 'image/jpeg', .8);
  if (fallback.size > transportLimit) throw new Error('Image exceeds the upload limit');
  return new File([fallback], 'reference.jpg', { type: fallback.type });
}

export async function prepareImage(file: File) {
  const url = URL.createObjectURL(file);
  try {
    const image = await loadImage(url);
    return await prepareSource(image, image.naturalWidth, image.naturalHeight);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function captureVideoFrame(video: HTMLVideoElement) {
  if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA || video.seeking) throw new Error('Video frame is loading');
  return prepareSource(video, video.videoWidth, video.videoHeight);
}

export async function makeThumbnail(url: string) {
  const image = await loadImage(url);
  return canvasFor(image, image.naturalWidth, image.naturalHeight, 160).toDataURL('image/jpeg', .66);
}

export async function downloadPng(url: string, variation: number) {
  const image = await loadImage(url);
  const png = await encode(canvasFor(image, image.naturalWidth, image.naturalHeight), 'image/png');
  const download = URL.createObjectURL(png);
  const link = document.createElement('a');
  link.href = download;
  link.download = `buildspace-visualizer-${variation + 1}.png`;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(download), 15_000);
}
