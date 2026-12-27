# Contributing

The most useful thing is a case where the page says something false about PostgreSQL. Please [open an issue](https://github.com/tahaghula/sold-twice/issues/new) with the SQL and what you expected.

## Changing the code

The tests need Chrome and a PostgreSQL 17. With Docker:

```
docker run -d --rm --name sold-twice-pg -e POSTGRES_PASSWORD=postgres -p 127.0.0.1:5439:5432 postgres:17
npm ci --ignore-scripts
npm test        # every order, the replay on PostgreSQL, and the page in Chrome
npm run docs    # links and counts on the pages match the project
docker stop sold-twice-pg
```

- Use another database with `DATABASE_URL`. The replay works in a schema called `sold_twice_test`, which it deletes at the end.
- Run one page check with `node test/page.mjs "keyboard"`. The last part is any piece of its name. Set `CHROME_PATH` if Chrome isn't found.
- When you change a way or add one, update `test/expected.json` and the two tables the docs check names.
- After a change of look, run `node scripts/share.mjs`. It redraws the picture for shared links.
- For a bug, add a check that fails without the fix.
