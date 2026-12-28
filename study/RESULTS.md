# How we tested Puddle First

The numbers here are filled in by a script from the study's saved results.

## What we found

**Among the blocked drains, clear the ones with the deepest puddle within 10 m last time. In simulated floods, when puddles were remembered well, this prevented more damage (the sum of peak water depths above all homes’ doorsteps) on average than any other simple choice we tried. We have not tested it on real drains.**

### On real streets: do floods come back to the same spots?

New Yorkers report flooded streets and clogged drains to the city, and the city publishes every report with its place and date ([311 Service Requests](https://data.cityofnewyork.us/Social-Services/311-Service-Requests-from-2020-to-Present/erm2-nwe9)). We took the ten days with the most reports of street flooding between January 2023 and 23 December 2026. For each, we chose 500 spots, each about 100 m wide, using only reports from three earlier years, up to a week before the storm. Added up over the ten days, 2,506 spots were reported flooded. A spot counts once for each day. How many were on that day's list?

| 500 spots chosen by | Flooded spots found |
|---|---|
| **Most past reports of a flooded street** | **329** |
| Most past reports of a clogged drain | 210 |
| Most past reports of sewer smell | 52 |
| Chance | 49 |

**Street floods came back to the same spots far more often than chance.** "Chance" means 500 spots drawn from all that ever sent one of these reports. We also made a stricter comparison, because some neighbourhoods simply flood or report more. We replaced every spot on the list with one drawn at random from all the spots in the same area, about 1 km wide, that had been reported flooded before. The draw can land on the same spot. That found about 107, and the list still found three times as many. Sewer smell is only a rough comparison, because there are far fewer such reports (9,602 against 24,744 for flooding). Past flooding also came first in total with other square sizes, numbers of spots and time spans.

A report is not a measurement, and some people report again and again. The best lists held about 1 in 8 of the spots reported flooded, and only about 1 in 15 of the listed spots was reported flooded that day. A spot is about 100 m wide, so this shows which block floods again, not which drain to clear. It is no proof that puddles beat dirt. If a clogged drain reported on the storm day counts as flooding too, the lead almost disappears (410 against 384). If only clogged drain reports count, past clogs win, 228 against 136. Whether clearing a drain helps, reports cannot tell. For that we need a simulation.

### In made-up neighbourhoods

We chose our rule while looking at 300 made-up neighbourhoods. Then we fixed it and rained on 300 new ones, under four assumptions about dirt and ground. Only the new ones are counted here. For each assumption we kept the ones where at least two homes flooded and drains could help, 71 to 222 of them. There we cleared three blocked drains in different ways. Damage is the depth of water above every doorstep, added up. The table shows, on average, how much of the avoidable part each way prevented. 100% is what clearing every drain prevents.

| Three drains chosen by | Dirt is anywhere | Dirt follows water | Many small dips | Water cannot leave |
|---|---|---|---|---|
| Chance | 24% | 39% | 23% | 30% |
| Dirtiest | 28% | 81% | 36% | 33% |
| Lowest drain | 80% | 89% | 53% | 73% |
| **Deepest puddle within 10 m, last time it rained** | 89% | 98% | 77% | 80% |
| The same, when other drains were blocked last time | 88% | 97% | 72% | 78% |
| The same, very badly remembered | 61% | 81% | 46% | 54% |
| Only the water on top of the drain | 88% | 95% | 65% | 77% |
| Neighbourhoods | 71 | 108 | 201 | 222 |

When puddles were remembered well, this rule came first in all four columns. If two drains share a puddle, the more blocked one comes first. Going for the dirtiest drain works well only if dirt collects where water does, and a volunteer may not know that in advance.

**The best choice that does not use puddles was the lowest drains.** The puddle rule was ahead of them by 9, 8, 25 and 7 points in the four columns, with a 95% margin of 4 to 6 points. In many neighbourhoods the two did equally well, within 1 point: 49 of 71, 85 of 108, 54 of 201 and 115 of 222. A puddle marks low ground, and it saves the volunteer a height survey.

In these four columns a drain is either mostly blocked (75 to 100%) or mostly clear (0 to 30%), so the dirtiest ones are hard to tell apart. We also tried drains with any blockage from 0 to 100%. In the 56 neighbourhoods that flooded, the dirtiest drains prevented 31%, the puddle rule 88% and the lowest drains 82%.

"Very badly remembered" means that each depth was multiplied by a random number, about two times in three between a seventh of the true depth and seven times it. Then the lowest drains are the better guide in all four columns, if someone knows how high the ground is.

**Where it fails.** The puddle rule prevented less than half of the damage in 34 of 201 neighbourhoods with many small dips and in 38 of 222 where water cannot leave. Of all those neighbourhoods, it did more than 1 point worse than chance in 6 and 16, and more than 1 point worse than the dirtiest drains in 18 and 15. It also prevented less than half in 8 of 179 in the first two columns. Neighbourhood 3 of 5, which you can play, is one we chose because the rule does not help much there: 3 homes flood with it and 3 without. The page explains why, and which drains do better.

**What it does not show.** We have not tested this rule on real drains. Remembered puddles were too deep or too shallow in our test, but never forgotten or put in the wrong place. The five neighbourhoods you can play are ones we picked from the first 300, with dirt spread at random. They are not counted in the table. The puddles and the flood come from the same model, so they agree more than real ones would. The list on "Your street" was not itself tested. Drains here never fill up from below. If the pipes run full in a heavy storm, clearing the grate helps less than this model says.

## Technical explanation

* **Water flow.** Each neighbourhood is a grid of 2,520 squares, 3 metres wide. Water moves between them with the local inertial form of the shallow water equations (Bates, Horritt and Fewtrell, 2010).
* **Drains.** Each drain takes in water as a weir when shallow and as an orifice when deep, reduced by its blockage.
* **Storms.** 80 mm in one hour, building to a peak halfway. Remembered puddles come from 10 mm in an hour, which already floods a home in 13 of the 71 neighbourhoods of the first column. With puddles from 5 mm, the rule prevented 88% there, and with puddles from 20 mm, 89%.
* **Checks.** On a plain slope in steady rain, our depth is within 1.2% of the textbook answer. Water in and water out agree to one part in a million, measured on one neighbourhood. With a quarter of the time step, the puddle choice prevented 89%, against 89% in the table. With a storm of 60 mm, it prevented 89% in the 62 of the 71 neighbourhoods where drains could still help, and with 110 mm, 88%. The storm, time step and 5 mm checks use the first column's neighbourhoods.
* **New York reports.** `study/real.js` reads three kinds of report from the city's open data and prints the table, seven variations and two counts with a different idea of what counts as flooded. The city renamed its reports on 29 July 2026, and the script counts both names.
* **The maps.** `study/map.js` turns two public files into one small file: squares about 100 m wide, never the exact place of a report. For the 17, every storm hits as many squares in each area about 1 km wide as it did, drawn from the squares there that ever sent a flooding report. This shows that reports come back to a block, not why.
* **The page.** Plain JavaScript and canvas. Your own storm is simulated live in the browser, offline, with no account and no AI model. The rows you compare it with were computed beforehand with the same code.

## Development process

**Challenges.** Our first result said that clearing the dirtiest drains is almost useless. Then we saw why: we had scattered the dirt at random, so of course it said nothing about water. When we let dirt follow water, the dirtiest drains prevented 81% instead of 28%. That is why the table now has four columns.

Our second mistake was the rule itself. It looked only at the water on top of each drain, but a neighbour remembers a puddle near one. We widened it to 10 m. We had now looked at our 300 neighbourhoods too often to trust them, so we made 300 new ones and counted only those. Where there are many small dips, the wider rule prevented 77% instead of 65%.

**Why the page asks about puddles.** We also ran a computer search that adds one drain at a time, each time the one that helps most. It needs a map of the ground and of every drain. The puddle question needs neither. In the first column the search prevented 91% of the damage and the puddle rule 89%.

**What we learned.** In our simulations, a well-remembered puddle was a better guide than how the drain looks.

**What is next.** Work with one city's drain volunteers: give half of them this question and half their usual list, and compare the streets after the next storms. In the model, add full pipes.
