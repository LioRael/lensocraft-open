import { open, readFile } from "node:fs/promises";
import { resolve } from "node:path";

import { importSyntheticIdentities } from "@backend/import-identities";
import * as schema from "@backend/schema";
import { drizzle } from "drizzle-orm/d1";
import { getPlatformProxy } from "wrangler";

const importToPrivateFile = async (
  database: D1Database,
  manifest: unknown,
  ticketsFile: string
) => {
  const output = await open(resolve(ticketsFile), "wx", 0o600);
  try {
    const result = await importSyntheticIdentities(
      drizzle(database, { schema }),
      manifest
    );
    await output.writeFile(JSON.stringify(result, null, 2));
    process.stdout.write(
      `Local synthetic import complete; ${result.tickets.length} one-time tickets written to the requested private file.\n`
    );
  } finally {
    await output.close();
  }
};
const run = async () => {
  const [mode, manifestFile, ticketsFile] = process.argv.slice(2);
  if (mode !== "--local-synthetic" || !manifestFile || !ticketsFile) {
    throw new Error(
      "Usage: npm run import:local -- --local-synthetic manifest.json NEW-ticket-file.json (synthetic data only)"
    );
  }
  const manifest = JSON.parse(await readFile(resolve(manifestFile), "utf8"));
  const proxy = await getPlatformProxy<Env>({
    configPath: "wrangler.jsonc",
    envFiles: [],
    remoteBindings: false,
  });
  try {
    await importToPrivateFile(proxy.env.DB, manifest, ticketsFile);
  } finally {
    await proxy.dispose();
  }
};
await run();
