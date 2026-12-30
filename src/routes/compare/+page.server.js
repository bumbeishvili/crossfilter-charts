import { LINES, TASK } from '../../../scripts/compare/prompts.js';
import runs from './runs.json';

export const prerender = true;

/** The prompts of the test, and the facts about each run. */
export const load = () => ({ task: TASK, lines: LINES, runs });
