# LensoCraft

LensoCraft is a Minecraft resource publishing project. This source snapshot pairs
its Next.js interface with a local backend built for Cloudflare Workers. The
demonstration covers accounts, teams, resource creation, archive uploads,
versioning, publication, discovery and downloads. It is not a hosted service
or a migration of a private deployment.

## Run locally

Use Node.js 24 and the package-manager version specified in the root
`package.json`. Install the frontend and the backend separately.

```sh
pnpm install --frozen-lockfile
cp .env.example .env.local
cd backend
npm ci --ignore-scripts
npm run migrate:local
npm run dev -- --test-scheduled
```

In another terminal at the project root, run `pnpm dev`. Open
http://localhost:3000 (use `localhost`, not `127.0.0.1`, for the browser).
Register a synthetic test account, create a resource, upload a synthetic
archive, add and publish a version, and open the published resource to download
it. No production credentials or Cloudflare deployment are required.

From `backend/`, run `npm run typecheck`, `npm test`, and `npm run test:docs`
for the local test suites. Worker build steps in those suites are dry runs.

## Licensing

Original project source is MIT licensed. Bundled fonts retain their own
licenses and provenance under `public/fonts/`. No trademark or additional
third-party rights are granted by this project's source license.
