import * as d3 from 'd3';

/** Draws on a canvas, for charts with more marks than a browser can handle as elements. */

const ENTER_MS = 900;

/**
 * Draws on the canvas of a chart, with the same origin as its SVG. `paint` receives the context and a share. In
 * the entrance animation, the share grows to 1, and `paint` draws that part of the marks. After a filter, the
 * old picture fades into the new one. Marks that are in both don't change.
 */
export function drawOnCanvas(chart, paint) {
	const { d3Container, svgWidth, svgHeight, marginLeft, marginTop, hasEntered, isEntering } =
		chart.getState();
	const ratio = window.devicePixelRatio || 1;
	const before = pictureOf(chart);
	const canvas = d3Container
		._add('canvas.cfc-canvas')
		.attr('width', svgWidth * ratio)
		.attr('height', svgHeight * ratio)
		.style('width', `${svgWidth}px`)
		.style('height', `${svgHeight}px`);
	const pen = canvas.node().getContext('2d');
	const draw = (share) => {
		pen.setTransform(ratio, 0, 0, ratio, 0, 0);
		pen.clearRect(0, 0, svgWidth, svgHeight);
		pen.translate(marginLeft, marginTop);
		pen.save();
		paint(pen, share);
		pen.restore();
	};
	canvas.interrupt();
	if (!hasEntered) return;
	if (!isEntering) return crossfade(chart, canvas, before, () => draw(1));
	canvas
		.transition()
		.duration(ENTER_MS)
		.ease(d3.easeQuadIn)
		.tween('paint', () => draw);
}

/** A copy of the canvas, or null if the change isn't animated. */
function pictureOf(chart) {
	const canvas = chart.getState().d3Container.select('.cfc-canvas').node();
	if (!canvas?.width || !canvas.height || !chart.isMoving()) return null;
	return copyOf(canvas);
}

function crossfade(chart, canvas, before, paint) {
	paint();
	const node = canvas.node();
	if (!before || before.width !== node.width || before.height !== node.height) return;
	const after = copyOf(node);
	const pen = node.getContext('2d');
	const show = (share) => {
		pen.setTransform(1, 0, 0, 1, 0, 0);
		pen.clearRect(0, 0, node.width, node.height);
		[
			[before, 1 - share],
			[after, share]
		].map(([picture, alpha]) => {
			pen.globalAlpha = alpha;
			pen.drawImage(picture, 0, 0);
		});
	};
	show(0);
	chart.animate(canvas).tween('crossfade', () => show);
}

function copyOf(canvas) {
	const copy = document.createElement('canvas');
	copy.width = canvas.width;
	copy.height = canvas.height;
	copy.getContext('2d').drawImage(canvas, 0, 0);
	return copy;
}
