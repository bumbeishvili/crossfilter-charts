/** The two prompts of the comparison on /compare. They differ only in the two lines about the library. */

export const TASK = `Make a dashboard for foods.csv, so that I can explore the data. The file has 50,000 foods from Open Food Facts. When I select something in one chart, all the other charts should show only the selected foods. Put the page in index.html. I will open it from a web server.`;

export const LINES = `Build it with crossfilter-charts.
Read https://crossfilter-charts.infoicy.com/llms.txt first.`;

export const PROMPTS = { default: TASK, library: `${TASK}\n\n${LINES}` };
