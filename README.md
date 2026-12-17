# Acme Storefront: one app for the four hackathon tools

An Express 5 API for a web shop, with the problems a real one gets, planted
on purpose:

| Where | Problem | Which tool finds it |
| --- | --- | --- |
| `routes/invoices.js` `downloadInvoice` | `zlib.gzipSync` of a 5 MB invoice blocks the event loop about 300 ms | Pocket Console, First Responder |
| `routes/prices.js` `lookupPrice` | reads and parses a 12 MB price file on every request (p95 over 100 ms) | Pocket Console, First Responder |
| `lib/response-cache.js` | caches responses by URL; the front end adds `_=<timestamp>`, so it never hits and only grows | Heap Whisperer, Pocket Console, First Responder |
| `package.json` | `nodemailer` can run programs (sendmail); upgrading `dotenv` 16 → 18 adds `child_process` | Dependency X-Ray |

`node server.js` serves on http://127.0.0.1:4000. `node server.js --traffic`
also sends its own customers' requests, for tools that don't send load.

## Set up (once)

Node 22 or 24, access to `nodesource/skunk` on GitHub (the tools' `npx`
branches live there), for step 4 the `gh` CLI signed in, and for
step 5 the N|Solid runtime and Claude Code.

```sh
git clone https://github.com/dobleuber/acme-storefront
cd acme-storefront
npm install
```

## 1. Dependency X-Ray: what the dependencies can do

```sh
npx -y github:nodesource/skunk#hack-scan                                  # every package in package-lock.json
npx -y github:nodesource/skunk#hack-scan diff dotenv@16.4.7 dotenv@18      # what the upgrade newly reaches (exit 2)
```

Expect: `nodemailer` reaches `proc` (runs programs); the dotenv upgrade adds
`child_process.spawn`.

## 2. Heap Whisperer: what leaks, and what holds it

```sh
npx -y github:nodesource/nsolid-plugin#hack-leak -- server.js --traffic
```

Expect: objects kept by `responses` at `lib/response-cache.js:3`, through `cached()`.

## 3. Pocket Console: a local N|Solid Console

```sh
npx -y github:nodesource/skunk#hack-box -- node server.js --traffic             # dashboard at http://127.0.0.1:47190
npx -y github:nodesource/skunk#hack-box --doctor 20 -- node server.js --traffic # diagnose once, write a report, exit
```

Expect: `downloadInvoice` blocks the event loop, `lookupPrice` is the hottest
function, and the heap keeps growing in `routes/recommendations.js`.

## 4. First Responder: from the alert to a verified pull request

```sh
npx -y github:nodesource/skunk#hack-responder          # asks before opening each pull request
npx -y github:nodesource/skunk#hack-responder --pr     # opens them without asking (live demo)
npx -y github:nodesource/skunk#hack-responder --no-pr  # keeps each fix on a local branch, pushes nothing
```

Don't pass `--traffic` here: First Responder sends the traffic in
`nsolid-responder.json` itself, and replays it to judge each fix. Expect three
incidents, each fixed by a playbook and measured (`sync-to-async`,
`hoist-constant-work`, `bound-cache`). Each verified fix goes on a
`nsolid/fix-*` branch and, with `gh` signed in, becomes a pull request into
`main` of this repo, with the measurements in its description.

Before running it again, close the earlier pull requests and delete their
`nsolid/fix-*` branches: while a branch and its open pull request exist, a
rerun shows that pull request instead of opening a new one.

## 5. Heap Whisperer with the N|Solid Console 7 (staging)

The same three-snapshot analysis, driven from Claude Code: the
`ns-advanced-memory-leak-hunter` skill takes the snapshots through the
Console 7 MCP server, downloads them and runs Heap Whisperer on them.

It needs the N|Solid runtime (`nsolid`, 6.3.9 or later) and Claude Code.

1. **Connect the app.** In the staging Console
   (https://skunk.staging.nodesource.io), open your tenant's **Connect
   agents** page, choose **New token…**, and put it in a `.env` file here.
   `.env` is in `.gitignore`; never commit the token.

   ```sh
   cat > .env <<'ENV'
   NSOLID_SAAS=<the token from Connect agents>
   NSOLID_APPNAME=acme-storefront
   ENV
   nsolid --env-file=.env server.js --traffic
   ```

   Start it about **5 minutes before the demo**: the leak grows about
   1.5 MB a minute, enough to see and small enough that each snapshot takes
   seconds. After half an hour or more, restart it: a heap of hundreds of MB
   takes a minute or more per snapshot.

2. **Add the Console's MCP server** to Claude Code. The first use opens the
   browser to sign in.

   ```sh
   claude mcp add -s user --transport http nsolid-staging https://skunk-mcp.staging.nodesource.io/mcp
   ```

3. **Install the plugin from its hackathon branch.** If you installed it
   from GitHub before, remove that marketplace first: they share a name.

   ```sh
   git clone -b claude/project-thread-qffccp https://github.com/nodesource/nsolid-plugin.git ~/nsolid-plugin-hack
   claude plugin marketplace remove nodesource
   claude plugin marketplace add ~/nsolid-plugin-hack
   claude plugin install nsolid-plugin@nodesource
   ```

   To update it later: `git -C ~/nsolid-plugin-hack pull && claude plugin marketplace update nodesource`.

4. **Ask for it.** Restart Claude Code in this folder and type:

   > Usa ns-advanced-memory-leak-hunter en app=acme-storefront. Toma tres heap snapshots con 30 segundos entre uno y otro y analízalos con heap-whisperer.

   It asks once before taking the snapshots (each pauses the process) and
   downloading them. Approve `download_asset` when asked: without the files
   there is nothing to analyze. The snapshots land in `.nsolid/assets/`,
   which is in `.gitignore`.

Expect: the `responses` Map in `lib/response-cache.js:3`, filled by
`routes/recommendations.js`, which keys the cache on `req.originalUrl`, so
the `_=<timestamp>` the front end adds makes every key new.
