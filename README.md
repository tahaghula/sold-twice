# Sold twice

**[Play it in your browser](https://tahaghula.github.io/sold-twice/)**

Two people press Buy on the last ticket. You decide whose step comes next, and try to sell it twice. Then you see every order the steps can happen in, and which of the usual fixes really work.

![Ana and Ben sit in the same seat, 12A. Sold twice!](share.png)

No account, no tracking, no server.

## What it shows

| Way to sell | Orders | Sold twice | Paid for nothing | What it costs |
|---|---|---|---|---|
| The usual way | 64 | 60 | 0 | Fails whenever both people look before either one has counted down |
| Look again | 188 | 120 | 64 | The gap is smaller and still open |
| One ticket per seat | 20 | 0 | 18 | The refusal comes after the payment, so somebody needs a refund |
| Lock the row | 2 | 0 | 0 | Everybody waits while the bank answers |
| One step | 6 | 0 | 0 | If the payment fails, the ticket has to go back |

The counts show which orders can go wrong, not how often. That depends on how many people buy at once and how long each step takes.

## What is real

The page works on a small copy of the database, in JavaScript. The tests replay all 280 orders on a real PostgreSQL, with one connection for each buyer, using the SQL shown on the page. They compare every step, and where the page makes somebody wait, they check that PostgreSQL blocks that connection too. [How it was measured](docs/how-it-was-measured.md) has the method and the limits.

## Run it yourself

You need Node.js 22 or newer.

```
npm ci --ignore-scripts
npm start
```

The tests also need Chrome and a PostgreSQL; [CONTRIBUTING.md](CONTRIBUTING.md) has the commands.

| File | What it holds |
|---|---|
| `src/engine.mjs` | The five ways, their SQL, and the search through every order |
| `src/app.mjs` | The page |
| `src/art.mjs`, `src/style.css` | The comic |
| `test/postgres.mjs` | The replay on PostgreSQL |

[Lessons](docs/lessons.md) has what went wrong on the way.

## Licence

The code is [MIT](LICENSE). The fonts Bangers and Comic Neue are under the SIL Open Font License, in `fonts/`.
