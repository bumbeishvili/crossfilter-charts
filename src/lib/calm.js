/** What a visitor does to use the page. Slow work waits until none of it has happened for CALM_MS. */
const SIGNS = ['scroll', 'wheel', 'touchmove', 'pointermove', 'pointerdown', 'keydown'];
const CALM_MS = 250;

let lastSign = 0;
let isPressed = false;

/** Starts to watch the visitor. Returns a function that stops it. */
export function watchVisitor() {
	const watcher = new AbortController();
	const listen = (names, listener) =>
		names.map((name) =>
			window.addEventListener(name, listener, {
				capture: true, // also hears a table that scrolls
				passive: true,
				signal: watcher.signal
			})
		);
	listen(SIGNS, () => (lastSign = performance.now()));
	listen(['pointerdown'], () => (isPressed = true));
	listen(['pointerup', 'pointercancel'], () => (isPressed = false));
	return () => watcher.abort();
}

/** Lets the browser draw the page and react to the visitor. */
export const nextFrame = () =>
	new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)));

/** Resolves when the visitor isn't scrolling, moving the pointer or typing. It always waits for one frame. */
export async function calm() {
	do await nextFrame();
	while (isPressed || performance.now() - lastSign < CALM_MS);
}
