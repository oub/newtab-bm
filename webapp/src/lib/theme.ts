import Browser, { type Manifest } from 'webextension-polyfill';

const toCss = (color?: Manifest.ThemeColor) =>
	Array.isArray(color) ? `rgb(${color.join(', ')})` : color;

const isDark = (color: string) => {
	const probe = document.createElement('span');
	probe.style.color = color;
	document.body.append(probe);
	const [r, g, b] = getComputedStyle(probe)
		.color.match(/[\d.]+/g)!
		.map(Number);
	probe.remove();
	return 0.2126 * r + 0.7152 * g + 0.0722 * b < 128;
};

const darkScheme = () => matchMedia('(prefers-color-scheme: dark)').matches;

export const retrieveThemeColors = async () => {
	const colors = (await Browser.theme?.getCurrent())?.colors;
	const backgroundColor = toCss(colors?.ntp_background ?? colors?.popup);
	const foregroundColor = toCss(colors?.ntp_text ?? colors?.popup_text);
	// Themes with a dark variant only report their light colors: ignore colors that contradict the scheme
	const dark = darkScheme();
	const mismatch = backgroundColor
		? isDark(backgroundColor) !== dark
		: !!foregroundColor && isDark(foregroundColor) === dark;
	if (mismatch) return {};
	return {
		backgroundColor,
		foregroundColor,
		cardBackgroundColor: toCss(colors?.ntp_card_background),
	};
};
