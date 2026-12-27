# How it was measured

## The orders

Each way to sell a ticket is a short list of steps. A step is the payment, or a piece of SQL that does one thing to one row. In "Lock the row", the first and last step also open and close the transaction. Ana and Ben each work through the list, and between any two steps the other one may go first. `explore` in `src/engine.mjs` walks through every possible order.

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
- who has paid, and how many tickets are left, as that buyer sees it;
- at the end, who has a ticket, how the story ends, and that no transaction was left open.

Where the page says that somebody has to wait, the test sends that person's statement anyway and asks PostgreSQL who is blocking it (`pg_blocking_pids`). It must be the other buyer.

The tests run on PostgreSQL 17 with its normal isolation level, Read Committed.

## Limits

- **Orders are not odds.** 60 of 64 does not mean that 94% of sales go wrong. How often it happens depends on how many people buy at once and how long each step takes, above all the bank. None of that was measured.
- Two buyers and one ticket. More people make more orders, not a new kind of fault.
- The payment is pretend and always works. A real one can fail or arrive twice, which needs its own protection.
- Each step counts as happening all at once. "One step" can still wait for a moment when two updates meet; PostgreSQL then checks the condition again, so the result stays right.
- Stricter isolation levels, such as Serializable with a retry, are not in the comparison.
