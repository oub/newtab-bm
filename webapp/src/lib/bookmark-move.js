/** @typedef {import('webextension-polyfill').Bookmarks.BookmarkTreeNode} BookmarkTreeNode */

/**
 * @param {BookmarkTreeNode} node
 * @param {string} id
 * @returns {BookmarkTreeNode | undefined}
 */
export function findNode(node, id) {
	if (node.id === id) return node;
	for (const child of node.children ?? []) {
		const result = findNode(child, id);
		if (result) return result;
	}
}

/**
 * @param {BookmarkTreeNode} node
 * @param {string} id
 * @returns {BookmarkTreeNode | undefined}
 */
function findParent(node, id) {
	if (node.children?.some((child) => child.id === id)) return node;
	for (const child of node.children ?? []) {
		const result = findParent(child, id);
		if (result) return result;
	}
}

/**
 * @param {BookmarkTreeNode} toolbar
 * @param {string} id
 * @param {string} parentId
 * @param {number} index Position before removal from the source folder.
 * @returns {{ parentId: string; index: number } | null}
 */
export function getMoveDestination(toolbar, id, parentId, index) {
	const item = findNode(toolbar, id);
	const source = findParent(toolbar, id);
	const destination = findNode(toolbar, parentId);
	if (!item || !source?.children || !destination?.children) {
		throw new Error('The bookmark or destination no longer exists.');
	}
	if (!Number.isInteger(index) || index < 0 || index > destination.children.length) {
		throw new Error('The destination position is invalid.');
	}
	if (findNode(item, destination.id)) {
		throw new Error('A folder cannot be moved into itself or one of its subfolders.');
	}
	const oldIndex = source.children.findIndex((child) => child.id === id);
	const targetIndex = source.id === destination.id && oldIndex < index ? index - 1 : index;
	return source.id === destination.id && oldIndex === targetIndex
		? null
		: { parentId: destination.id, index: targetIndex };
}
