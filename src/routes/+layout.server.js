import { description, homepage as site, license, repository } from '../../package.json';

export const prerender = true;

/** Facts about the library from package.json, for the head and the menu of every page. */
export const load = () => ({
	site,
	description,
	license,
	repository,
	code: `https://github.com/${repository.replace('github:', '')}`
});
