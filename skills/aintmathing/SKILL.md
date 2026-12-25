---
name: aintmathing
description: Check that totals, percentages, growth figures and dates in a document agree. Use after writing or editing any report, quote, budget or deck with numbers, or when asked to check the maths.
---

# aintmathing

Arithmetic, not judgement: it recomputes totals, line amounts, shares, growth and weekdays from the document's own numbers.

## Run it

```bash
npx --yes aintmathing <file or folder> --json
```

For text that is not in a file, pipe it: `... | npx --yes aintmathing - --json`.

Each result has a `status`:

- `wrong`: the document's own numbers prove a mistake.
- `check`: two things disagree, and there may be a reason.
- `adds-up`: nothing found in what could be compared. `stats.proven` of `stats.numbers` were compared, so say that, not "all numbers are correct".
- `blocked`: the file could not be read. Say so. Never describe it as checked.

Each finding has `title`, `math` (the working), `hint` (the likely cause) and `where`.

## Then

- **In a document you wrote:** fix it and run the check again. Go back to the source data to decide which number is wrong. Do not change a total only to make the check pass.
- **In the user's document:** list what was found with the working. Do not correct it unless they ask, because the tool knows that two numbers disagree, not which one is right.
- Fix line items before totals. A finding's hint says when a total is only wrong because of a line above it.
- If a finding is mistaken (a table that was never meant to add up), say so in one line and move on.

## Limits

It does not know whether a figure is true. It cannot read scans, charts, pictures, PDFs that need a password or old .doc, .xls and .ppt files. Sentences are only understood in English.
