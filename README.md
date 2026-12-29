# Lead Pipeline Dashboard

A dashboard that turns a shared sales lead sheet into a clear weekly picture, and writes the reminder emails that keep the sheet up to date.

**[Open the live demo](https://lead-pipeline-dashboard-sigma.vercel.app)**

**This is a demo. Every company, person, email address and number in it is invented.** No real data is used, nothing is sent, and any edit you make stays in your own browser.

## The problem

A marketing team passes leads to sales reps through a shared spreadsheet. Three things kept going wrong:

- Someone had to filter the sheet again and again to answer simple questions, such as how many leads came in or how many were lost.
- Many leads had no status, so the numbers could not be trusted.
- Reps had to be chased by hand for updates.

The sales team could not be asked to change the sheet or fill in a second one, so the solution had to work with the sheet as it was.

## What it does

| Page | What it answers |
| --- | --- |
| Overview | How many leads came in, where they stand and why some were lost |
| All leads | Search and filter every lead, and open one to see its details |
| Needs attention | Which leads have no rep, no status, or have been open for over 30 days |
| Quarter overview | What happened in a quarter compared with the one before |
| Team | How each rep's leads are moving |
| Clients & revenue | What signed clients brought in each quarter |
| Reminder emails | What each rep would receive this week |

## How the reminder emails work

- One short email per rep every Wednesday. The first week of a month and the second week of a quarter have their own versions.
- Each email names at most three leads per list and counts the rest, so the rep opens the dashboard to see them.
- Hot leads come first. Other leads take turns, so the same names do not repeat every week.
- The quarterly email adds a short summary of the rep's results.

## How it is built

The working version runs on Google Apps Script. It reads a Google Sheet without changing it, and a timed trigger sends the emails. This demo uses the same rules with plain HTML, CSS and JavaScript, and no libraries.

| File | Purpose |
| --- | --- |
| `data.js` | Creates the invented leads, always relative to today's date |
| `logic.js` | Status, financial quarter (April to March) and reminder rules |
| `app.js` | Draws the pages |
| `test.js` | Checks the rules on several dates |

## Run it

Open `index.html` in a browser. To run the checks, install Node.js and use:

```
node test.js
```

## My role

I defined the problem, decided what the dashboard and emails should show, tested them with real use, and set up the working version. The code was written with the help of an AI coding assistant, Claude Code.
