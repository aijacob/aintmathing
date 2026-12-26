<p align="center">
  <a href="https://aijacob.github.io/aintmathing/">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="assets/logo-dark.svg">
      <img src="assets/logo.svg" width="320" alt="aintmathing">
    </picture>
  </a>
</p>

<h1 align="center">Spellcheck for numbers</h1>

<p align="center"><b>Check if the totals, percentages and dates in a PDF, Word or Excel file are right.</b></p>

<p align="center">
  <a href="https://aijacob.github.io/aintmathing/"><img src="https://img.shields.io/badge/check_a_file_now-d5212e?style=for-the-badge" alt="Check a file now"></a>
</p>

<p align="center">
  <a href="https://github.com/aijacob/aintmathing/actions/workflows/ci.yml"><img src="https://github.com/aijacob/aintmathing/actions/workflows/ci.yml/badge.svg?branch=main" alt="Test status"></a>
  <a href="https://github.com/aijacob/aintmathing/releases/latest"><img src="https://img.shields.io/github/v/release/aijacob/aintmathing?color=1b2742" alt="Latest release"></a>
  <a href="https://www.npmjs.com/package/aintmathing"><img src="https://img.shields.io/npm/v/aintmathing?color=1b2742" alt="npm version"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-1b2742" alt="MIT licence"></a>
  <a href="package.json"><img src="https://img.shields.io/badge/runtime_dependencies-0-1b2742" alt="No runtime dependencies"></a>
</p>

<p align="center">
  <a href="#what-it-checks">What it checks</a> &nbsp;|&nbsp;
  <a href="#command-line">Command line</a> &nbsp;|&nbsp;
  <a href="#github-action">GitHub Action</a> &nbsp;|&nbsp;
  <a href="#agent-skill">Agent skill</a> &nbsp;|&nbsp;
  <a href="#questions">Questions</a>
</p>

![Three documents being checked: a quote, a budget and a report. Wrong numbers are circled in red with the right value written next to them.](assets/demo.gif)

**aintmathing is a free, open source tool that checks whether the numbers in a document add up.** It reads PDF, Word, Excel, PowerPoint, CSV, Markdown and plain text, finds wrong totals, percentages, growth figures and dates, and shows the working for each one. It uses arithmetic, not AI, so the same file always gets the same answer. Your file never leaves your device.

Your spellchecker will happily pass a quote where the total is wrong. So will most people, right up until the client adds it up.

## It found two typos in a US government table

![Table 324, Arrests by Sex and Age. 608.2 is circled with 520.5 written above it, and 109.2 with 10.9.](assets/arrests.png)

This is [Table 324](https://www2.census.gov/library/publications/2011/compendia/statab/131ed/tables/12s0324.pdf) of the Statistical Abstract of the United States, published in 2011 and still online with both mistakes. Nobody told the tool what the columns mean. It noticed that male plus female makes the total in the other rows and not in these two.

## Try it

**In your browser:** [aijacob.github.io/aintmathing](https://aijacob.github.io/aintmathing/). Drop in one file or fifty, or click one of the four samples. Nothing is uploaded: the page is one HTML file whose own security policy blocks every network request. Save it and it works without internet.

**In a terminal:**

```bash
npx aintmathing proposal.docx
```

```text
proposal.docx  the math ain't mathing: 2 wrong

  ✗ Total should be 5,400, not 4,600  table 1, under "Budget"
    1,200 + 3,400 + 800 = 5,400
    It is off by exactly the value of "Hosting", so that row was probably left out.

  ✗ 26 December 2026 is a Saturday, not a Friday  under "Next steps"
```

## What it checks

![Six examples with corrections in red pen: a total, a percentage, a growth figure, a weekday, an Excel SUM that misses a row, and a figure in the text that differs from the table.](assets/checks.png)

| | Examples |
| --- | --- |
| Totals | Rows, columns, subtotals, discounts, tax. Says when a row was left out, counted twice, or typed with two digits swapped |
| Lines | Quantity x price, and any other rule most rows of a table follow. This works in any language, because it learns the rule from the table |
| Percentages | "156 of 240 (62%)", shares of a total, "11 (3.2%)" cells, splits that come to 105% |
| Growth | "up 12% from 1,350 to 1,480" is 9.6%. Tells you when the change was divided by the new value, or when percent should be percentage points |
| Dates | "Friday, 26 December 2026" in over 30 languages, 31 June, "12-16 March (6 nights)" |
| Spreadsheets | A `SUM` that stops one row early, and numbers stored as text that `SUM` skips in silence |
| Contradictions | "Four reasons" followed by three, or a total in the text that differs from the table |

It reads `1,234.56`, `1.234,56`, `1 234,56`, `1'234.56` and `12,34,567`, Arabic digits, `1.2M`, `3 crore`, and negatives in brackets.

Two levels keep it honest. **Wrong** means the document's own numbers prove it. **To look at** means two things disagree and there may be a good reason. Differences that rounding explains are not reported unless you ask with `--notes`.

## Who it is for

- **Freelancers and agencies:** quotes, proposals and invoices, before the client finds the mistake
- **Finance and operations:** budgets, price lists and supplier invoices, before they are paid
- **Marketing and analysts:** monthly reports and decks full of percentages and growth figures
- **Researchers and students:** tables in papers and theses
- **Anyone writing with ChatGPT or another AI:** sums and percentages are where chatbots slip

## Command line

Needs Node 20.12 or newer. There is nothing else to install.

```bash
npx aintmathing quote.pdf budget.xlsx  # check some files
npx aintmathing ./proposals            # check a folder
pbpaste | npx aintmathing -            # check what you copied (Mac)
Get-Clipboard | npx aintmathing -      # the same in PowerShell
```

| Option | What it does |
| --- | --- |
| `--strict` | Also fail on things to look at, not only on proven mistakes |
| `--ignore count,weekday` | Skip some checks. `--list` shows all ids |
| `--notes` | Show harmless rounding differences too |
| `--fail-on never` | Report, but always exit with 0 |
| `--json` | Output for scripts |

It exits with 0 when the numbers hold up, 1 when something is wrong, and 2 when a file could not be checked.

<details>
<summary>Use it from JavaScript</summary>

```bash
npm install aintmathing
```

```js
import { readFile } from 'node:fs/promises';
import { check } from 'aintmathing';

const report = check(await readFile('quote.pdf'), { name: 'quote.pdf' });
report.status;                 // 'adds-up', 'check', 'wrong' or 'blocked'
for (const f of report.findings) console.log(f.level, f.title, f.math, f.where);

check('156 of 240 (62%)').findings[0].want;   // '65%'
```

</details>

## GitHub Action

Marks the line in the pull request where the numbers go wrong.

```yaml
- uses: actions/checkout@v7
- uses: aijacob/aintmathing@v1.0.1
  with:
    path: docs reports
```

Or before every commit, with [pre-commit](https://pre-commit.com):

```yaml
- repo: https://github.com/aijacob/aintmathing
  rev: v1.0.1
  hooks:
    - id: aintmathing
```

## Agent skill

Language models are good at writing a table and bad at adding it up. This makes a coding agent run the check on any report, quote or spreadsheet it writes, before it hands it over.

```bash
npx skills add aijacob/aintmathing
```

## How it was tested

A tool like this is useless if it cries wolf, so it was run over public documents and every "wrong" was then checked by hand.

| Collection | Files | Marked wrong | Real mistakes |
| --- | --- | --- | --- |
| PDFs from [pdf.js](https://github.com/mozilla/pdf.js), [Tabula](https://github.com/tabulapdf/tabula-java) and [pdfplumber](https://github.com/jsvine/pdfplumber) | 1,325 | 5 numbers | 4 |
| Markdown from 14 public repositories, translations included | 31,520 | 5 numbers | 5 |
| Office files from [Apache POI](https://github.com/apache/poi) | 677 | 10 numbers | 4 |

The six false ones in the last row come from three odd test files: a trading sheet, a list of field sizes and a Russian building estimate with totals inside totals.

It does miss things. Two scripts change one digit at a time and count what gets noticed:

| Changed numbers in | Noticed | False alarms before the change |
| --- | --- | --- |
| 6,000 made-up invoices, in four number styles | 97% | 0 |
| 134 real tables, mostly rounded statistics | 74% | 0, tables with a mark were left out |

Most misses are changes in the last digit, which look the same as rounding. Repeat it with `scripts/invoices.mjs` and `scripts/measure.mjs`.

47 tests run on every push, on Linux and Windows, and by hand on a Mac. A browser test clicks through the page.

## Safe with files from strangers

A checker opens files that other people made, so it was attacked before release. More than 100,000 randomly damaged files did not crash it. Small files that unpack into gigabytes are refused within seconds. Control codes hidden in a document cannot reach your terminal, and neither text nor file names can slip commands into a build log. Found a way around that? See [SECURITY.md](SECURITY.md).

## What it cannot do

- It compares your numbers with each other. It cannot tell whether your revenue really was 1.2 million.
- "It adds up" means nothing was found in what could be compared. The report says how many numbers that was.
- It cannot read scans, pictures, charts, PDFs that need a password, or old `.doc`, `.xls` and `.ppt` files. It says so instead of calling them correct.
- Sentences are only understood in English. Tables, number formats and dates work in many languages.
- PDF has no real tables, only letters at positions. Unusual layouts can be read wrongly.
- It never changes your file. It doesn't know which of two numbers is the right one, and often only you do.

## Questions

### How do I check if the totals in a PDF add up?

Open the [web app](https://aijacob.github.io/aintmathing/) and choose the PDF. It reads the tables, adds up every row and column, and circles any total that is wrong with the right number next to it. Word, Excel, PowerPoint and CSV files work the same way.

### How do I check an invoice or quote for calculation errors?

Drop it in. It checks quantity times price on each line, then the subtotal, discount, VAT or other tax, and the total. If only one line is wrong and the total is right, it says so.

### Can it find mistakes in Excel formulas?

It finds two common ones: a `SUM` that stops one row early, and numbers stored as text that `SUM` skips. It also compares every total with the cells above and beside it. It is not a full formula audit.

### How do I check the numbers in a report written by AI?

Paste the text or drop in the file. To make a coding agent check its own work, add the [agent skill](#agent-skill).

### Can't I just ask a chatbot?

You can, and it may notice things this doesn't. It may also miss a wrong total in a long table, or invent one.

| | aintmathing | A chatbot | Excel's own error checking |
| --- | --- | --- | --- |
| Opens PDF, Word and PowerPoint | Yes | Usually | No |
| Same answer every time | Yes | No | Yes |
| Works without uploading the file | Yes | Usually not | Yes, on desktop |
| Shows the working | Yes | If you ask | No |
| Understands what the text means | No | Yes | No |

### Our numbers are rounded. Will it complain?

No. Every number is treated as the small range it stands for, so 33.3% three times may make 100%, and 1.2 million agrees with 1,180,000.

### Is there something similar?

[Adds Up](https://github.com/Aphro4266/adds-up) is a set of written instructions for an AI assistant, and [tallycheck](https://github.com/LeeGyeongPil/tallycheck) is an agent skill with a script for Markdown reports in English and Korean. For checking text against its source data, try [numcheck](https://github.com/Paulneumanndev/numcheck). aintmathing is the one that opens your PDF or Excel file without an AI model.

## Contributing

```bash
npm install
npm test
npm run build    # writes docs/index.html, the whole web app in one file
```

The best bug report is a number it marked that was fine, or one it missed. Please paste the few rows that matter instead of a private document, because issues are public.

If it saved you from sending a wrong total, a star helps other people find it.

## Licence

[MIT](LICENSE), free for personal and commercial use. Made by [Athul Iyju Jacob](https://athuliyjujacob.com). The fonts are Andika and Kalam, both under the SIL Open Font License. The arrests table is a work of the US government and in the public domain.
