# Puddle First

**Some New York blocks are reported flooded again and again. Which do you check before the next storm, and which drain there first?**

We took the ten days with the most reports of street flooding to New York City between January 2023 and 23 December 2026. In all, 2,144 different spots, each about 100 m wide, were reported on those days, and 57 of them in three or more of the storms. If each neighbourhood's reports had landed on random spots inside areas about 1 km wide, about 17 would have.

For each storm we then listed the 500 spots with the most flooding reports in the three years before it, stopping a week before. Added up over the ten storms, 2,506 spots were reported (a spot counts once for each day), and the lists held 329 of them. Spots drawn at random from those reported before in the same areas would have held about 107, and 500 spots anywhere about 49. So 13 in 100 is far better than luck and far from a forecast.

Lists made from clogged drain reports held 210, but if a clogged drain reported on the storm day counts as flooding too, the two are close: 410 against 384. If only clogged drain reports count, past clogged drains win: 228 against 136. A report is not a measurement, and some places report more than others.

We group reports into roughly 100-metre squares. They cannot tell us which individual drain to clear. For the drain, we built neighbourhoods on a computer and flooded them. Among the blocked drains, clear the ones with the deepest puddle within 10 m last time. When puddles were remembered well, this rule came first on average under all four assumptions we tried, though not in every single neighbourhood. We chose the rule on neighbourhoods 1 to 300 and tested it on 301 to 600. We generated 300 neighbourhoods per scenario. Between 71 and 222 met our criteria for evaluating preventable flooding. We added up the peak water depth above each home’s doorstep. We included a neighbourhood only if at least two homes flooded before clearing and clearing every drain reduced that sum by at least 3 cm. With well-remembered puddles, clearing three drains achieved 77–98% of the reduction in total above-doorstep water depth achieved by clearing every drain, averaged by scenario.

Open `index.html`. There is nothing to install, no account and no network request.

* **New York.** Watch ten real storms, and select a dot to see how often that spot came back.
* **Before the storm.** Choose how many spots you have time for, let one of the ten storms arrive and count how many were on your list. Download the citywide list for the city's drain programme or the five spots nearest your pin for a volunteer with an hour to spare.
* **Try a street.** On a made-up street, pick three drains, start the rain and watch the water move. Then compare your choice with others.
* **Your street.** List the drains you know and where puddles form. Print a short list of what to clear first.
* **How we tested it.** Results, method and limits.

All tables, checks and failures are in [`study/RESULTS.md`](study/RESULTS.md).

## Run the checks

The saved results are included, so `node study/summary.js` works at once. To run a study again, run its line and then `summary.js`. Two lines read `summary.json` from the last run. The lines with `>` need Bash or PowerShell 7 because Windows PowerShell 5.1 saves those files in an encoding the scripts cannot read.

```
node study/study.js 301 375 > study/parts/0.jsonl   # then 376 450, 451 525, 526 600 into 1, 2 and 3
node study/study.js 3 3 > study/scenes.jsonl        # the five neighbourhoods under Try a street: also 162, 46, 9 and 230, with >>
node study/storms.js 0 1 > study/storms.jsonl       # the same choices in other storms
node study/memory.js 0 1 > study/memory.jsonl       # puddles from 5, 10 and 20 mm, needs summary.json
node study/fine.js 0 1 > study/fine.jsonl           # quarter time step, needs summary.json
node study/stress.js random 301 600 >> study/stress.jsonl   # also follows, bumpy and walled; empty the file first
node study/stress.js spread 301 600 > study/spread.jsonl   # any blockage from 0 to 100%
node study/real.js                                 # New York reports, needs the internet; the saved answer is study/real.json, with the day we read it added by hand
node study/map.js FLOODING.csv BOROUGHS.geojson     # writes nyc.js, the maps and the lists; the two downloads are named at the top of the script
node study/summary.js                              # writes results.js and study/summary.json
node study/steps.js 302 319 324                          # smaller time steps
python test/browser.py                             # needs Playwright
```

| File | Job |
| --- | --- |
| `flood.js` | water flow, drains, rain, flooded homes |
| `towns.js` | made-up neighbourhoods, the same ones every time |
| `nyc.js` | ten storms of New York flood reports, the lists made before them and the outline of the city |
| `draw.js`, `app.js`, `style.css` | the page |
| `study/` | the comparison of ways to choose |

The flow method is from Bates, Horritt and Fewtrell (2010). We have not tested this rule on real drains, and drains here never back up from full pipes. Changing the simulation time step can change the number of homes counted as flooded.

Map data: New York City, 311 Service Requests from 2020 to Present (erm2-nwe9) and Borough Boundaries (gthc-hcne, Department of City Planning), both from NYC Open Data, downloaded on 26 December 2026.

Built with Claude Code and OpenAI Codex. MIT licence.
