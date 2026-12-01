/** @typedef {'bookmark' | 'group'} BookmarkFormMode */
/**
 * @typedef {
 *   | { valid: true, value: { mode: 'group', title: string } }
 *   | { valid: true, value: { mode: 'bookmark', title: string, url: string } }
 *   | { valid: false, error: string }
 * } BookmarkFormValidation
 */

/**
 * @param {BookmarkFormMode} mode
 * @param {string} title
 * @param {string} url
 * @returns {BookmarkFormValidation}
 */
export function validateBookmarkForm(mode, title, url) {
	const normalizedTitle = title.trim();
	if (mode === 'group') {
		return normalizedTitle
			? { valid: true, value: { mode, title: normalizedTitle } }
			: { valid: false, error: 'Enter a name for the group.' };
	}

	/** @type {URL} */
	let parsed;
	try {
		parsed = new globalThis.URL(url.trim());
		if (!['http:', 'https:'].includes(parsed.protocol))
			throw new Error('Use an HTTP or HTTPS URL.');
	} catch {
		return { valid: false, error: 'Enter a valid HTTP or HTTPS URL.' };
	}
	if (!normalizedTitle) return { valid: false, error: 'Enter a title for the bookmark.' };

	return {
		valid: true,
		value: { mode, title: normalizedTitle, url: parsed.href },
	};
}
