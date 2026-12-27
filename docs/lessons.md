# Lessons

**The real database found a fault in the page.** The first version of "One ticket per seat" asked the `shows` table how many tickets were left, but its last step only wrote to `seats`. The copy in JavaScript quietly counted down as well, so everything on the page looked right. In the replay, all 20 of its orders differed from PostgreSQL. Now the first step counts the seats.

**The popular fix makes a second kind of fault.** Looking again just before counting down sounds safe. It leaves the gap open, and it adds people who have paid and get nothing.

**A fix can be right and still cost something.** The lock never fails here, but it holds everybody up for as long as the bank takes. That is why the page has a cost next to every result.
