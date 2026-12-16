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
branches live there), and for step 4 the `gh` CLI signed in.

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
