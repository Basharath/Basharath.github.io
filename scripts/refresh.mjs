/**
 * Refreshes src/data/live.json: latest releases, articles and star counts.
 * Runs before every deploy (see .github/workflows/deploy.yml), so visitors never call these services themselves.
 * A source that fails or returns something unexpected keeps its previous values.
 */
import { readFile, writeFile } from 'node:fs/promises';

const FILE = new URL('../src/data/live.json', import.meta.url);
const POSTS = 5;

const get = async (url, headers = {}, retries = 2) => {
  try {
    const res = await fetch(url, { headers, signal: AbortSignal.timeout(15_000) });
    if (!res.ok) throw new Error(`${url} answered ${res.status}`);
    return res;
  } catch (error) {
    if (!retries) throw error;
    await new Promise((resolve) => setTimeout(resolve, 1500));
    return get(url, headers, retries - 1);
  }
};

const day = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw new Error(`Not a date: ${value}`);
  return date.toISOString().slice(0, 10);
};

/** The App Store's own record of the current version. */
async function appStoreRelease(appId) {
  const { results } = await (await get(`https://itunes.apple.com/lookup?id=${appId}`)).json();
  const { version, currentVersionReleaseDate } = results[0];
  if (!/^\d+(\.\d+)+$/.test(version)) throw new Error('No version in the App Store answer');
  return { version, date: day(currentVersionReleaseDate) };
}

/** Changelog pages list the newest first, as a version followed by its date. */
async function changelogRelease(slug) {
  const html = await (await get(`https://devapt.com/${slug}/changelog`)).text();
  const text = html
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/g, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ');
  const match = text.match(/(\d+\.\d+\.\d+)[\s,]*(?:released )?((?:[A-Z][a-z]+ \d{1,2}, \d{4})|(?:\d{1,2} [A-Z][a-z]+ \d{4}))/);
  if (!match) throw new Error(`No dated version on the ${slug} changelog`);
  return { version: match[1], date: day(`${match[2]} UTC`) };
}

async function posts() {
  const xml = await (await get('https://devapt.com/feed.xml')).text();
  const items = xml.split('<item>').slice(1).map((item) => ({
    title: item.match(/<title><!\[CDATA\[([\s\S]*?)\]\]><\/title>/)?.[1].trim(),
    url: item.match(/<link>(.*?)<\/link>/)?.[1].trim(),
    date: item.match(/<pubDate>(.*?)<\/pubDate>/)?.[1],
  }));
  const valid = items
    .filter((post) => post.title && post.date && post.url?.startsWith('https://devapt.com/'))
    .map((post) => ({ ...post, date: day(post.date) }))
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, POSTS);
  if (!valid.length) throw new Error('No articles in the feed');
  return valid;
}

async function stars(repo) {
  const token = process.env.GITHUB_TOKEN;
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  const { stargazers_count } = await (await get(`https://api.github.com/repos/Basharath/${repo}`, headers)).json();
  if (!Number.isInteger(stargazers_count)) throw new Error(`No star count for ${repo}`);
  return stargazers_count;
}

const live = JSON.parse(await readFile(FILE, 'utf8'));

const sources = [
  ['SinceWhen release', async () => (live.releases.sincewhen = await appStoreRelease('6759450144'))],
  ...['copy-text-easily', 'voltmark', 'textcard'].map((slug) => [
    `${slug} release`,
    async () => (live.releases[slug] = await changelogRelease(slug)),
  ]),
  ['articles', async () => (live.posts = await posts())],
  ['FormEasy stars', async () => (live.stars.FormEasy = await stars('FormEasy'))],
];

const results = await Promise.allSettled(sources.map(([, load]) => load()));
results.forEach((result, i) => {
  const [name] = sources[i];
  if (result.status === 'fulfilled') return console.log(`✓ ${name}`);
  const message = `${name} not refreshed, keeping the last value: ${result.reason.message}`;
  console.log(process.env.GITHUB_ACTIONS ? `::warning::${message}` : `✗ ${message}`);
});

if (results.some((result) => result.status === 'fulfilled')) live.refreshed = new Date().toISOString();
await writeFile(FILE, `${JSON.stringify(live, null, 2)}\n`);
