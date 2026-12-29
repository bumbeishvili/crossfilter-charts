/**
 * The letters that store the numbers of the map shapes. The first ONE_LETTER of them are a number by themselves.
 * The others say that more letters follow. Letters that need an escape in a string are left out.
 */
export const LETTERS = Array.from({ length: 93 }, (_, i) => String.fromCharCode(33 + i))
	.filter((letter) => !['"', '\\'].includes(letter))
	.join('');
export const ONE_LETTER = 60;
