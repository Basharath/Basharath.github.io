export interface LittleThing {
  name: string;
  url: string;
}

const devapt = (slug: string) => `https://devapt.com/${slug}`;

/** Listed for completeness, never highlighted. */
export const littleThings: { group: string; items: LittleThing[] }[] = [
  {
    group: 'Tools',
    items: [
      { name: 'Background Remover', url: devapt('background-remover') },
      { name: 'HEIC to JPG', url: devapt('heic-to-jpg') },
      { name: 'Image to WebP', url: devapt('image-to-webp') },
      { name: 'PNG to WebP', url: devapt('png-to-webp') },
      { name: 'WebP to PNG', url: devapt('webp-to-png') },
      { name: 'WebP to JPG', url: devapt('webp-to-jpg') },
      { name: 'Link Transformer', url: devapt('link-transformer') },
      { name: 'Tweet Counter', url: devapt('twitter-counter') },
      { name: 'Days Since Calculator', url: devapt('days-since-calculator') },
    ],
  },
  {
    group: 'Open source',
    items: [
      { name: 'Formify', url: 'https://github.com/Basharath/Formify' },
      { name: 'Gladiator theme for VS Code', url: 'https://marketplace.visualstudio.com/items?itemName=Basharath.gladiator-theme' },
    ],
  },
];
