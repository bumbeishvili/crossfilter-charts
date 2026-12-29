/**
 * Creates library/icon-names.js: the drawings of the icons that a config can use by name.
 *
 * The file contains the drawings. If it imported them from Lucide, a bundler would make a separate download for
 * each icon that a chart type also uses.
 *
 *   node scripts/make-icons.js
 */
import { writeFileSync } from 'node:fs';
import * as lucide from 'lucide';

/** The name of each icon in the library, and its name in Lucide. */
const NAMES = {
	activity: 'Activity',
	alert: 'TriangleAlert',
	apple: 'Apple',
	area: 'ChartArea',
	bars: 'ChartBar',
	beef: 'Beef',
	boxes: 'Boxes',
	briefcase: 'Briefcase',
	building: 'Building2',
	calendar: 'CalendarDays',
	candy: 'Candy',
	car: 'Car',
	cart: 'ShoppingCart',
	check: 'Check',
	clock: 'Clock',
	columns: 'ChartColumn',
	cookie: 'Cookie',
	croissant: 'Croissant',
	donut: 'ChartPie',
	drink: 'CupSoda',
	drop: 'Droplet',
	factory: 'Factory',
	film: 'Film',
	fish: 'Fish',
	flame: 'Flame',
	flow: 'Workflow',
	gauge: 'Gauge',
	globe: 'Globe',
	grid: 'Grid3x3',
	hash: 'Hash',
	heart: 'Heart',
	home: 'House',
	info: 'Info',
	layout: 'LayoutGrid',
	leaf: 'Leaf',
	line: 'ChartLine',
	list: 'List',
	map: 'Map',
	milk: 'Milk',
	minus: 'Minus',
	money: 'Banknote',
	mountain: 'Mountain',
	music: 'Music',
	package: 'Package',
	palette: 'Palette',
	percent: 'Percent',
	pin: 'MapPin',
	pizza: 'Pizza',
	plane: 'Plane',
	plus: 'Plus',
	popcorn: 'Popcorn',
	range: 'ChartNoAxesGantt',
	salad: 'Salad',
	save: 'Download',
	scatter: 'ChartScatter',
	search: 'Search',
	sparkles: 'Sparkles',
	star: 'Star',
	sun: 'Sun',
	swap: 'ArrowLeftRight',
	table: 'Table2',
	tag: 'Tag',
	thermometer: 'Thermometer',
	trophy: 'Trophy',
	truck: 'Truck',
	user: 'User',
	users: 'Users',
	utensils: 'Utensils',
	waves: 'Waves',
	wheat: 'Wheat',
	wine: 'Wine',
	x: 'X',
	zap: 'Zap'
};

const icons = Object.entries(NAMES).map(([name, inLucide]) => {
	if (!lucide[inLucide]) throw new Error(`Lucide has no icon "${inLucide}", which "${name}" uses.`);
	return `\t${name}: ${JSON.stringify(lucide[inLucide])}`;
});

writeFileSync(
	'library/icon-names.js',
	`// Made by scripts/make-icons.js from Lucide, which has an ISC license.
export const ICONS = {
${icons.join(',\n')}
};
`
);
console.log(icons.length, 'icons');
