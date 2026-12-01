/** Space kept between a group drop target and the neighbouring labels and headers */
export const groupTargetGap = 6;

// Insertion buttons span the whole row height, so only the tiles are measured
const contentSelector = 'ol > li dt, ol > li [data-drag-handle]';

function visibleRects(section: Element) {
	const rects: DOMRect[] = [];
	for (const element of section.querySelectorAll<HTMLElement>(contentSelector)) {
		const rect = element.getBoundingClientRect();
		if (rect.height > 0) rects.push(rect);
	}
	return rects;
}

/** Bottom of the visible content of a group: label text, or tiles without labels */
export function groupContentBottom(section: Element) {
	let bottom = -Infinity;
	for (const label of section.querySelectorAll<HTMLElement>('ol > li dd > div')) {
		if (!label.getClientRects().length || !label.textContent?.trim()) continue;
		const range = document.createRange();
		range.selectNodeContents(label);
		bottom = Math.max(
			bottom,
			Math.min(label.getBoundingClientRect().bottom, range.getBoundingClientRect().bottom)
		);
	}
	for (const rect of visibleRects(section)) bottom = Math.max(bottom, rect.bottom);
	return bottom === -Infinity ? section.getBoundingClientRect().bottom : bottom;
}

/** Top of the visible content of a group: its header, or its first tiles */
export function groupContentTop(section: Element) {
	const header = section.querySelector(':scope > hgroup h1')?.getBoundingClientRect();
	if (header && header.height > 0) return header.top;
	let top = Infinity;
	for (const rect of visibleRects(section)) top = Math.min(top, rect.top);
	return top === Infinity ? section.getBoundingClientRect().top : top;
}

/** Bottom of the page content, above its padding */
export function pageContentBottom(page: HTMLElement) {
	return page.getBoundingClientRect().bottom - parseFloat(getComputedStyle(page).paddingBottom);
}

export function previousGroup(element: Element) {
	let sibling = element.previousElementSibling;
	while (sibling && sibling.tagName !== 'SECTION') sibling = sibling.previousElementSibling;
	return sibling ?? undefined;
}

export function nextGroup(element: Element) {
	let sibling = element.nextElementSibling;
	while (sibling && sibling.tagName !== 'SECTION') sibling = sibling.nextElementSibling;
	return sibling ?? undefined;
}

/** Observes the page and its groups, calling `measure` on every layout change */
export function observeGroups(page: HTMLElement, measure: () => void) {
	const observer = new ResizeObserver(measure);
	observer.observe(page);
	for (const child of page.children) observer.observe(child);
	measure();
	return () => observer.disconnect();
}
