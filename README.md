# Lacuna

Finds the refusals in a claim file that never got a letter. A model reads the file and quotes it. Fixed rules list what has no letter. A person decides.

This is a prototype. All claims are synthetic, no letter is sent, and it has not been tested with an insurer.

![Lacuna claim screen: one refusal, its quote, and the decision panel](docs/lacuna.webp)

## Result

Three sets of 12 new synthetic claims, 3 runs each. Ready letters: Lacuna 316, 302 and 271; a naive prompt 33, 20 and 17. Details in [evals/NAIVE.md](evals/NAIVE.md).

## Run it

    npm install
    npm run dev

With no settings, the data goes to a local database in `.data/`.

| Variable | Use |
|---|---|
| `DATABASE_URL` | Postgres. Run `npm run db:migrate` once. Without it, Vercel keeps data in memory and the site is read only |
| `ANTHROPIC_API_KEY` | Live model runs on a host. Without it, a local machine uses the `claude` command |
| `ACCESS_CODE` | Needed on a host for runs and decisions. Without it, a host is read only |
| `NOLETTER_LOCAL` | Set to `1` to run a production build on your own machine with writes open. Never set it on a host |

## Check it

    npm run typecheck && npm run lint && npm test && npm run build
