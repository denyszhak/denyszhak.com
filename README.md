# denyszhak.com

My personal site. Posts on systems engineering, observability, ML, and open source.

Live at [denyszhak.com](https://denyszhak.com).

## Stack

- [Vite](https://vitejs.dev) + React
- Deployed on [Vercel](https://vercel.com)
- View / like tracking via [Upstash Redis](https://upstash.com)

## Local development

```bash
npm install
npm run dev
```

`npm run dev` only runs the Vite frontend, without serverless functions. It shows the live site's real view and like counts, read-only: views and likes from local development are not recorded. To run the API route itself (view and like tracking), use `vercel dev` instead.

Required environment variables in `.env` (see `.env.example`):

- `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`
