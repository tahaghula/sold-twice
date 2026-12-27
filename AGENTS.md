# Working on this project

[CONTRIBUTING.md](CONTRIBUTING.md) says how to run and change it, [docs/how-it-was-measured.md](docs/how-it-was-measured.md) what the numbers mean.

## Code Review Rules

- Treat it as P1 when a step's `run` in `src/engine.mjs` does something its `sql` doesn't. Safe path: `test/postgres.mjs` replays it, with no exception made for one way.
- Treat it as P1 when a text on the page reads as a chance of failure. The counts are orders, not odds.
