export const imageTypes = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const imageLimit = 10 * 1024 * 1024;
export const videoLimit = 50 * 1024 * 1024;
export const transportLimit = 3_750_000;
export const promptLimit = 1200;

export const styles = ['photorealistic', 'modern', 'minimal', 'luxury', 'day', 'night'] as const;
export const ratios = ['auto', '1:1', '3:2', '2:3', '16:9'] as const;
export type VisualizerStyle = (typeof styles)[number];
export type VisualizerRatio = (typeof ratios)[number];
export type VisualizerError = 'image' | 'size' | 'prompt' | 'options' | 'unsafe' | 'rate_limit' | 'auth' | 'setup' | 'timeout' | 'failed';

export type GenerationOptions = { prompt: string; style: VisualizerStyle; aspectRatio: VisualizerRatio; n: number };
