import type { ImageMetadata } from 'astro';
import type { WorkId } from './work';

const files = import.meta.glob<ImageMetadata>('../assets/icons/*.webp', { eager: true, import: 'default' });

/** Each product's real app icon. */
export const icon = (id: WorkId) => files[`../assets/icons/${id}.webp`];
