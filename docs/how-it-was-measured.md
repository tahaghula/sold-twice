# How it was measured

## The orders

Each way to sell a ticket is a short list of steps. A step is one SQL statement, or the payment. Ana and Ben each work through the list, and between any two steps the other one may go first. `explore` in `src/engine.mjs` walks through every possible order.

Somebody who finds the ticket gone stops there, which is why there are fewer orders than a plain shuffle would give. Somebody who waits for a lock can't go until it is free.

An order ends in one of three ways:

- **Sold twice:** two people have a ticket.
- **Paid for nothing:** more people have paid than have a ticket.
- **Fine:** neither.

`test/engine.mjs` finds the same orders a second way, by dealing the turns in each possible way and skipping anybody who can't go. Both lists must be equal.

## The results

| Way | Orders | Sold twice | Paid for nothing |
|---|---|---|---|
| The usual way | 64 | 60 | 0 |
| Look again | 188 | 120 | 64 |
| One ticket per seat | 20 | 0 | 18 |
| Lock the row | 2 | 0 | 0 |
| One step | 6 | 0 | 0 |

## The replay on PostgreSQL

`test/postgres.mjs` opens one connection for each buyer and sends the SQL shown on the page, in each of the 280 orders. After every step it compares:

- whether the database turned the buyer away;
- how many tickets are left, as that buyer sees it;
- at the end, who has a ticket.

Where the page says that somebody has to wait, the test sends that person's statement anyway and asks PostgreSQL who is blocking it (`pg_blocking_pids`). It must be the other buyer.

The tests run on PostgreSQL 17 with its normal isolation level, Read Committed.

## Limits

- **Orders are not odds.** 60 of 64 does not mean that 94% of sales go wrong. Two people rarely buy in the same few milliseconds, and some orders are far more likely than others.
- Two buyers and one ticket. More people make more orders, not a new kind of fault.
- The payment is pretend and always works. A real one can fail or arrive twice, which needs its own protection.
- Each statement counts as one step. That holds here because each one touches a single row.
- Stricter isolation levels, such as Serializable with a retry, are not in the comparison.
