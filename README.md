# NoLetter

Finds the refusals in a claim file that never got a letter. A model reads the file and quotes it. Fixed rules list what has no letter. A person decides.

This is a prototype. All claims are synthetic, no letter is sent, and it has not been tested with an insurer.

## Run it

    npm install
    npm run dev

With no settings, the data goes to a local database in `.data/`.

| Variable | Use |
|---|---|
| `DATABASE_URL` | Postgres. Run `npm run db:migrate` once. Without it, a host keeps data in memory only |
| `ANTHROPIC_API_KEY` | Live model runs on a host. Without it, a local machine uses the `claude` command |
| `ACCESS_CODE` | Needed on a host for runs and decisions. Without it, a host is read only |

## Check it

    npm run typecheck && npm run lint && npm test && npm run build
