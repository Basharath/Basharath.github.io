import type { ImageMetadata } from 'astro';

const files = import.meta.glob<ImageMetadata>('../assets/presets/*.webp', { eager: true, import: 'default' });

/** Real AppScreenPro presets, by file name. */
export const preset = (name: string) => files[`../assets/presets/${name}.webp`];
