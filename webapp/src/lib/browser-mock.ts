import type { Bookmarks } from 'webextension-polyfill';

const initialToolbar: Bookmarks.BookmarkTreeNode = {
	id: '1',
	title: 'Bookmarks toolbar',
	type: 'folder',
	children: [
		{
			id: 'github',
			title: 'GitHub',
			type: 'bookmark',
			url: 'https://github.com/',
		},
		{
			id: 'development',
			title: 'Development',
			type: 'folder',
			children: [
				{
					id: 'svelte',
					title: 'Svelte',
					type: 'bookmark',
					url: 'https://svelte.dev/',
				},
				{
					id: 'vite',
					title: 'Vite',
					type: 'bookmark',
					url: 'https://vite.dev/',
				},
				{
					id: 'goo',
					title: 'Goo',
					type: 'bookmark',
					url: 'https://goo.gl/',
				},
				{
					id: 'mdn',
					title: 'MDN Web Docs',
					type: 'bookmark',
					url: 'https://developer.mozilla.org/',
				},
				{
					id: 'mock-reference-folder',
					title: 'Reference',
					type: 'folder',
					children: [
						{
							id: 'mock-typescript',
							title: 'TypeScript',
							type: 'bookmark',
							url: 'https://www.typescriptlang.org/',
						},
					],
				},
			],
		},
		{
			id: 'separator',
			title: '',
			type: 'separator',
		},
		{
			id: 'mozilla',
			title: 'Mozilla',
			type: 'bookmark',
			url: 'https://www.mozilla.org/',
		},
	],
};

const storageKey = 'newtab-bm-mock-bookmarks';
const storedToolbar = localStorage.getItem(storageKey);
let toolbar: Bookmarks.BookmarkTreeNode = storedToolbar
	? JSON.parse(storedToolbar)
	: structuredClone(initialToolbar);

function findNode(
	node: Bookmarks.BookmarkTreeNode,
	id: string
): Bookmarks.BookmarkTreeNode | undefined {
	if (node.id === id) return node;
	for (const child of node.children ?? []) {
		const found = findNode(child, id);
		if (found) return found;
	}
}

const fixtureVersionKey = 'newtab-bm-mock-fixture-version';
if (storedToolbar && !localStorage.getItem(fixtureVersionKey)) {
	const destination = findNode(toolbar, 'development');
	const example = findNode(initialToolbar, 'mock-reference-folder');
	if (destination?.children && example && !findNode(toolbar, example.id)) {
		destination.children.push(structuredClone(example));
		localStorage.setItem(storageKey, JSON.stringify(toolbar));
	}
}
localStorage.setItem(fixtureVersionKey, '1');

function findParent(
	node: Bookmarks.BookmarkTreeNode,
	id: string
): Bookmarks.BookmarkTreeNode | undefined {
	if (node.children?.some((child) => child.id === id)) return node;
	for (const child of node.children ?? []) {
		const found = findParent(child, id);
		if (found) return found;
	}
}

function event() {
	const listeners = new Set<() => void>();
	return {
		addListener: (listener: () => void) => listeners.add(listener),
		removeListener: (listener: () => void) => listeners.delete(listener),
		emit: () => listeners.forEach((listener) => listener()),
	};
}

const onCreated = event();
const onMoved = event();
const onChanged = event();
const onRemoved = event();
const noopEvent = event();
const save = () => localStorage.setItem(storageKey, JSON.stringify(toolbar));

window.addEventListener('storage', (event) => {
	if (event.key === storageKey) {
		toolbar = event.newValue ? JSON.parse(event.newValue) : structuredClone(initialToolbar);
		onChanged.emit();
	}
});

const Browser = {
	bookmarks: {
		getSubTree: async (id: string) => {
			const node = findNode(toolbar, id);
			if (!node) return [];
			// Like the real API, every child knows its parent
			const withParents = (item: Bookmarks.BookmarkTreeNode): Bookmarks.BookmarkTreeNode => ({
				...item,
				children: item.children?.map((child) =>
					withParents({ ...child, parentId: item.id })
				),
			});
			return [withParents(structuredClone(node))];
		},
		create: async ({
			index,
			type,
			...details
		}: {
			parentId: string;
			title?: string;
			url?: string;
			type?: 'bookmark' | 'folder' | 'separator';
			index?: number;
		}) => {
			const parent = findNode(toolbar, details.parentId);
			if (!parent?.children) throw new Error('Destination folder not found.');
			const kind = type ?? (details.url ? 'bookmark' : 'folder');
			const node = {
				id: crypto.randomUUID(),
				title: '',
				...details,
				type: kind,
				...(kind === 'folder' ? { children: [] } : {}),
			};
			parent.children.splice(index ?? parent.children.length, 0, node);
			save();
			onCreated.emit();
			return node;
		},
		update: async (id: string, changes: { title?: string; url?: string }) => {
			const node = findNode(toolbar, id);
			if (!node) throw new Error('Bookmark not found.');
			Object.assign(node, changes);
			save();
			onChanged.emit();
			return structuredClone(node);
		},
		move: async (id: string, destination: { parentId: string; index: number }) => {
			const parent = findParent(toolbar, id);
			const target = findNode(toolbar, destination.parentId);
			const index = parent?.children?.findIndex((child) => child.id === id) ?? -1;
			if (!parent?.children || !target?.children || index < 0)
				throw new Error('Bookmark or destination not found.');
			const [node] = parent.children.splice(index, 1);
			target.children.splice(destination.index, 0, node);
			save();
			onMoved.emit();
			return node;
		},
		remove: async (id: string) => {
			const parent = findParent(toolbar, id);
			const index = parent?.children?.findIndex((child) => child.id === id) ?? -1;
			if (!parent?.children || index < 0) throw new Error('Bookmark not found.');
			parent.children.splice(index, 1);
			save();
			onRemoved.emit();
		},
		removeTree: async (id: string) => {
			const parent = findParent(toolbar, id);
			const index = parent?.children?.findIndex((child) => child.id === id) ?? -1;
			if (!parent?.children || index < 0) throw new Error('Bookmark not found.');
			parent.children.splice(index, 1);
			save();
			onRemoved.emit();
		},
		onChanged,
		onCreated,
		onRemoved,
		onMoved,
	},
	permissions: {
		request: async () => true,
	},
	tabs: {
		query: async () => [{ id: 1, title: 'Example page', url: 'https://example.com/' }],
	},
	topSites: {
		get: async () => [
			{
				url: 'https://github.com/',
				title: 'GitHub',
			},
			{
				url: 'https://svelte.dev/',
				title: 'Svelte',
			},
			{
				url: 'https://vite.dev/',
				title: 'Vite',
			},
			{
				url: 'https://goo.gl/',
				title: 'Google Shortcuts',
				favicon: '/favicons/globe.svg',
			},
			{
				url: 'https://developer.mozilla.org/',
				title: 'MDN Web Docs',
			},
			{
				url: 'https://www.mozilla.org/',
				title: 'Mozilla',
			},
		],
	},
	theme: {
		getCurrent: async () => ({ colors: {} }),
		onUpdated: noopEvent,
	},
};

export default Browser;
