import type { Platform, Report } from "./types";

/**
 * Integration point for live scraping.
 *
 * Replace the body with calls to your Apify actors (Instagram, X, YouTube),
 * e.g. via `apify-client`:
 *
 *   const client = new ApifyClient({ token: process.env.APIFY_TOKEN });
 *   const run = await client.actor("<actor-id>").call({ ...input });
 *   const { items } = await client.dataset(run.defaultDatasetId).listItems();
 *
 * Then map the dataset items to `Post[]`, derive trends / ideas /
 * improvements (rules or an LLM call), and return a full `Report`
 * with `source: "apify"`.
 */
export async function runApifyResearch(
  _competitor: string,
  _platforms: Platform[],
): Promise<Report> {
  throw new Error("Apify actors are not connected yet. See lib/apify.ts.");
}

export const apifyConfigured = (): boolean => Boolean(process.env.APIFY_TOKEN);
