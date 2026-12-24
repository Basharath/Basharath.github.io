export interface Work {
  id: string;
  name: string;
  /** Shown on the closed row. */
  summary: string;
  /** The line people should remember, shown when the row is open. */
  headline: string;
  body: string;
  cta: string;
  kind: string;
  url: string;
}

/** The order people see them in. The first one starts open. */
export const work = [
  {
    id: 'sincewhen',
    name: 'SinceWhen',
    summary: 'Remembers the last time, so you don’t have to',
    headline: 'When did you last change your bedsheets?',
    body: 'SinceWhen remembers the last time you did anything, and nudges you when it’s time again.',
    cta: 'Get the iPhone app',
    kind: 'iPhone app',
    url: 'https://devapt.com/sincewhen',
  },
  {
    id: 'copy-text-easily',
    name: 'Copy Text Easily',
    summary: 'One click copies a whole sentence',
    headline: 'Click a sentence. It’s yours.',
    body: 'No dragging, no grabbing half a word. Go on, click one up there. It really copies.',
    cta: 'Add to Chrome',
    kind: 'Chrome extension',
    url: 'https://devapt.com/copy-text-easily',
  },
  {
    id: 'voltmark',
    name: 'Voltmark',
    summary: 'Three keys to any bookmark',
    headline: 'You saved that recipe. Good luck finding it.',
    body: 'Or press three keys. Voltmark finds any bookmark from any page, even when you can’t spell it.',
    cta: 'Add to Chrome',
    kind: 'Chrome extension',
    url: 'https://devapt.com/voltmark',
  },
  {
    id: 'appscreenpro',
    name: 'AppScreenPro',
    summary: 'Store screenshots in every size',
    headline: 'Your app is ready. Your screenshots aren’t.',
    body: 'Turn plain captures into store pages like these, in every size Apple and Google ask for.',
    cta: 'Open AppScreenPro',
    kind: 'Web app',
    url: 'https://appscreenpro.com',
  },
  {
    id: 'link-snapper',
    name: 'Link Snapper',
    summary: 'Copies links without the trackers',
    headline: 'Share the shoes, not your whole history.',
    body: 'Link Snapper drops everything a link carries that isn’t the link.',
    cta: 'Add to Chrome',
    kind: 'Chrome extension',
    url: 'https://devapt.com/link-snapper',
  },
  {
    id: 'textcard',
    name: 'Textcard',
    summary: 'Turns selected text into a picture',
    headline: 'Good words deserve better than a screenshot.',
    body: 'Select, press a shortcut, paste a picture worth posting.',
    cta: 'Add to Chrome',
    kind: 'Chrome extension',
    url: 'https://devapt.com/textcard',
  },
  {
    id: 'formeasy',
    name: 'FormEasy',
    summary: 'Sends form replies to your Google Sheet',
    headline: 'Your contact form doesn’t need a server.',
    body: 'Every reply becomes a row in a sheet you already know how to use.',
    cta: 'See how it works',
    kind: 'Open source library',
    url: 'https://devapt.com/formeasy',
  },
  {
    id: 'pdfjar',
    name: 'PDFJar',
    summary: 'PDF tools that never see your files',
    headline: 'Your tax return is nobody else’s business.',
    body: 'Merge, split and shrink PDFs right in your browser. Nothing is uploaded.',
    cta: 'Open PDFJar',
    kind: 'Web app',
    url: 'https://pdfjar.com',
  },
  {
    id: 'make-chrome-plugin',
    name: 'Make Chrome Plugin',
    summary: 'Your own extension, built in 14 days',
    headline: 'There’s a gap in your toolbar. Let’s fill it.',
    body: 'Tell me what slows you down. I’ll design it, build it and get it into the Web Store.',
    cta: 'Start yours',
    kind: 'Service',
    url: 'https://makechromeplugin.com',
  },
] as const satisfies readonly Work[];

export type WorkId = (typeof work)[number]['id'];
export const byId = (id: WorkId): Work => work.find((item) => item.id === id)!;

export const past = [
  { name: 'Quicky AI', year: 2023, line: 'AI answers for any text you select', status: 'Acquired', url: 'https://devapt.com/quicky-ai' },
  { name: 'viaNotion', year: 2023, line: 'Scheduled posts from Notion to X and LinkedIn', status: 'Retired', url: 'https://devapt.com/vianotion' },
  { name: 'Tweetlet', year: 2022, line: 'Turned tweets and text into images', status: 'Acquired', url: 'https://devapt.com/tweetlet' },
];
