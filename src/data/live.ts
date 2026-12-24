import data from './live.json';

interface Release {
  version: string;
  date: string;
}

interface Live {
  refreshed: string;
  releases: Record<string, Release>;
  posts: { title: string; url: string; date: string }[];
  stars: Record<string, number>;
}

/** Written by scripts/refresh.mjs before each deploy. */
export const live: Live = data;
