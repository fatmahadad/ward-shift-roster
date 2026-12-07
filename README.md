# Ward — Weekly Shift Roster

A shift board for a small team. Add your team and their weekly limits, then fill the week either by hand or with one button, and the board refuses to break its own rules.

## What it does

- Seven days across three shifts: morning, evening and night.
- One shift per person per day, and never more than the weekly limit set for that person.
- Each empty cell offers only the people who are actually free for it, with their current load shown, so a double-booking is never offered in the first place.
- "Fill empty slots" builds the rest of the week by giving each empty slot to the least-loaded person who is allowed to take it.
- A load bar per person shows how full their week is, and the whole week exports to a CSV file.

## Built with

Plain HTML, CSS and JavaScript. No frameworks, no build step, no dependencies.

```
index.html   team form, the board, the load list
styles.css   table layout, chips, load bars
app.js       storage, the rules, auto-fill, CSV export
```

## Running it

Open `index.html` in a browser, or serve the folder:

```
python3 -m http.server 8000
```
