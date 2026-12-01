<script lang="ts">
	import { onDestroy, onMount, setContext, tick, type Snippet } from 'svelte';
	import Browser, { type Bookmarks } from 'webextension-polyfill';
	import { findNode, getMoveDestination } from './bookmark-move';
	import { loadToolbarTree, type FaviconedBookmark } from './bookmarks';
	import BookmarkEditDialog from './BookmarkEditDialog.svelte';
	import DragPreview from './DragPreview.svelte';
	import {
		editorContext,
		type BookmarkEditor,
		type DragTarget,
		type DropEdgePosition,
	} from './editor';
	import EditIcon from './icons/EditIcon.svelte';
	import { closePopup, showPopup } from './popup';
	import { settings } from './settings';

	// Firefox's .button-background[type='primary']; an unknown button type still submits forms.
	const buttonType = (primary: boolean): Record<string, string> => ({
		type: primary ? 'primary' : 'button',
	});

	const toggles = [
		{
			key: 'headers',
			label: 'Headers',
			values: [
				{ value: 'always', label: 'Headers' },
				{ value: 'never', label: 'No headers' },
			],
		},
		{
			key: 'labels',
			label: 'Labels',
			values: [
				{ value: 'always', label: 'Labels' },
				{ value: 'hover', label: 'On Hover' },
				{ value: 'never', label: 'No labels' },
			],
		},
	] as const;

	let { editing = $bindable(false), children }: { editing?: boolean; children: Snippet } =
		$props();

	let toolbar: Bookmarks.BookmarkTreeNode | null = $state(null);
	let title = $state('');
	let url = $state('');
	let addTarget: { parentId: string; beforeId?: string } | null = $state(null);
	let addChoiceOpen = $state(false);
	let addMode: 'choose' | 'bookmark' | 'group' = $state('choose');
	let editedBookmark: FaviconedBookmark | null = $state(null);
	let addDialog: HTMLDialogElement | null = $state(null);
	let selectedId = $state('');
	let error = $state('');
	let busy = $state(false);
	let dragged: FaviconedBookmark | null = $state(null);
	let titleInput: HTMLInputElement | null = $state(null);
	let target: DragTarget | null = $state(null);
	let pointer = $state({ x: 0, y: 0 });
	let grab = $state({ x: 0, y: 0, width: 0 });
	let committingDrag = false;
	let loadVersion = 0;
	let emptyImage: HTMLImageElement | null = null;

	async function load() {
		const version = ++loadVersion;
		try {
			const result = await loadToolbarTree();
			if (version !== loadVersion) return;
			toolbar = result;
		} catch (cause) {
			if (version === loadVersion) error = `Unable to load bookmarks: ${String(cause)}`;
		}
	}

	onMount(() => {
		emptyImage = new Image();
		emptyImage.src =
			'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
		void load();
		const events = [
			Browser.bookmarks.onCreated,
			Browser.bookmarks.onChanged,
			Browser.bookmarks.onMoved,
			Browser.bookmarks.onRemoved,
		];
		for (const event of events) event.addListener(load);
		return () => {
			loadVersion++;
			for (const event of events) event.removeListener(load);
		};
	});

	onDestroy(() => {
		if (addDialog) closePopup(addDialog);
	});

	async function openAdd(parentId: string, beforeId?: string) {
		addTarget = { parentId, beforeId };
		addChoiceOpen = true;
		addMode = 'choose';
		editedBookmark = null;
		title = '';
		url = 'https://';
		error = '';
	}

	async function chooseAdd(mode: 'bookmark' | 'group') {
		addChoiceOpen = false;
		addMode = mode;
		error = '';
		await tick();
		if (addDialog) showPopup(addDialog);
		await tick();
		titleInput?.focus();
	}

	function dismissAddChoices(event: PointerEvent) {
		if (!addChoiceOpen) return;
		if (
			event.target instanceof Element &&
			event.target.closest('.add-choice-panel, button.drop.add')
		)
			return;
		addChoiceOpen = false;
		addTarget = null;
		error = '';
	}

	function dismissAddChoicesOnEscape(event: KeyboardEvent) {
		if (!addChoiceOpen || event.key !== 'Escape') return;
		addChoiceOpen = false;
		addTarget = null;
		error = '';
	}

	function insertIndex(): number {
		if (!toolbar || !addTarget) throw new Error('Nothing to add.');
		const folder = findNode(toolbar, addTarget.parentId);
		if (!folder?.children) throw new Error('The destination folder no longer exists.');
		return addTarget.beforeId
			? folder.children.findIndex((item) => item.id === addTarget!.beforeId)
			: -1;
	}

	async function addSeparator() {
		if (busy || !addTarget) return;
		busy = true;
		error = '';
		try {
			const index = insertIndex();
			await Browser.bookmarks.create({
				parentId: addTarget.parentId,
				type: 'separator',
				...(index >= 0 ? { index } : {}),
			} as Bookmarks.CreateDetails);
			closeAdd();
			await load();
		} catch (cause) {
			error = `Unable to add separator: ${String(cause)}`;
		} finally {
			busy = false;
		}
	}

	async function openEdit(bookmark: FaviconedBookmark) {
		if (dragged || busy) return;
		editedBookmark = bookmark;
		addTarget = null;
		addChoiceOpen = false;
		addMode = bookmark.type === 'folder' ? 'group' : 'bookmark';
		title = bookmark.title;
		url = bookmark.url ?? '';
		error = '';
		await tick();
		if (addDialog) showPopup(addDialog);
		titleInput?.focus();
	}

	function closeAdd() {
		if (addDialog) closePopup(addDialog);
		addChoiceOpen = false;
		addTarget = null;
		editedBookmark = null;
	}

	const addDialogTitle = $derived(
		addMode === 'choose'
			? 'Add'
			: `${editedBookmark ? 'Edit' : 'Add'} ${addMode === 'group' ? 'group' : 'bookmark'}`
	);

	async function createBookmark(event: SubmitEvent) {
		event.preventDefault();
		if (busy || !toolbar || (!addTarget && !editedBookmark)) return;
		error = '';
		if (addMode === 'group') {
			if (!title.trim()) {
				error = 'Enter a name for the group.';
				return;
			}
			busy = true;
			try {
				if (editedBookmark) {
					await Browser.bookmarks.update(editedBookmark.id, { title: title.trim() });
				} else {
					const index = insertIndex();
					await Browser.bookmarks.create({
						parentId: addTarget!.parentId,
						title: title.trim(),
						...(index >= 0 ? { index } : {}),
					});
				}
				closeAdd();
				await load();
			} catch (cause) {
				error = `${editedBookmark ? 'Unable to update' : 'Unable to add'} group: ${String(cause)}`;
			} finally {
				busy = false;
			}
			return;
		}
		let parsed: URL;
		try {
			parsed = new URL(url.trim());
			if (!['http:', 'https:'].includes(parsed.protocol))
				throw new Error('Use an HTTP or HTTPS URL.');
		} catch {
			error = 'Enter a valid HTTP or HTTPS URL.';
			return;
		}
		if (!title.trim()) {
			error = 'Enter a title for the bookmark.';
			return;
		}
		busy = true;
		if (editedBookmark) {
			try {
				await Browser.bookmarks.update(editedBookmark.id, {
					title: title.trim(),
					url: parsed.href,
				});
				closeAdd();
				await load();
			} catch (cause) {
				error = `Unable to update bookmark: ${String(cause)}`;
			} finally {
				busy = false;
			}
			return;
		}
		try {
			if (!addTarget) return;
			const index = insertIndex();
			await Browser.bookmarks.create({
				parentId: addTarget.parentId,
				title: title.trim(),
				url: parsed.href,
				...(index >= 0 ? { index } : {}),
			});
			closeAdd();
			await load();
		} catch (cause) {
			error = `Unable to add bookmark: ${String(cause)}`;
		} finally {
			busy = false;
		}
	}

	async function deleteBookmark(
		bookmark: FaviconedBookmark,
		closeDialog = false
	): Promise<boolean> {
		if (busy) return false;
		error = '';
		busy = true;
		try {
			if (bookmark.type === 'folder') {
				await Browser.bookmarks.removeTree(bookmark.id);
			} else {
				await Browser.bookmarks.remove(bookmark.id);
			}
			if (selectedId === bookmark.id) selectedId = '';
			if (dragged?.id === bookmark.id) endDrag();
			if (closeDialog) closeAdd();
			await load();
			return true;
		} catch (cause) {
			error = `Unable to delete bookmark: ${cause instanceof Error ? cause.message : String(cause)}`;
			return false;
		} finally {
			busy = false;
		}
	}

	function dragStart(event: DragEvent, bookmark: FaviconedBookmark) {
		if (!event.dataTransfer) return;
		selectedId = bookmark.id;
		dragged = bookmark;
		target = null;
		event.dataTransfer.effectAllowed = 'move';
		event.dataTransfer.setData('text/plain', bookmark.id);
		const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
		grab =
			rect.width < 40
				? { x: 10, y: 10, width: 0 }
				: { x: event.clientX - rect.left, y: event.clientY - rect.top, width: rect.width };
		pointer = { x: event.clientX, y: event.clientY };
		if (emptyImage) event.dataTransfer.setDragImage(emptyImage, 0, 0);
	}

	// Popups live in the top layer; the ghost joins it after them so it stays on top.
	function aboveDialogs(node: HTMLElement) {
		if (typeof node.showPopover === 'function') node.showPopover();
	}

	function trackPointer(event: DragEvent) {
		if (dragged) pointer = { x: event.clientX, y: event.clientY };
	}

	function endDrag() {
		if (committingDrag) return;
		dragged = null;
		target = null;
		selectedId = '';
	}

	function hover(
		event: DragEvent,
		parentId: string,
		beforeId?: string,
		onFolder = false,
		bar = false,
		edge?: DropEdgePosition
	) {
		if (!dragged || !toolbar || busy) return;
		event.stopPropagation();
		// Groups go between top-level groups through bars only; bars accept groups only
		const isGroup = dragged.type === 'folder';
		if (bar ? !isGroup : isGroup && parentId === toolbar.id && !onFolder) {
			target = null;
			return;
		}
		if (bar) {
			// The bar right after the dragged group is also its current position
			const folders = toolbar.children?.filter((item) => item.type === 'folder') ?? [];
			const position = folders.findIndex((item) => item.id === dragged!.id);
			if (position >= 0 && beforeId === folders[position + 1]?.id) beforeId = dragged.id;
		}
		const folder = findNode(toolbar, parentId);
		const index = beforeId
			? folder?.children?.findIndex((item) => item.id === beforeId)
			: folder?.children?.length;
		try {
			if (index === undefined) throw new Error('Destination folder not found.');
			if (getMoveDestination(toolbar, dragged.id, parentId, index) === null) {
				beforeId = dragged.id;
				onFolder = false;
				edge = undefined;
			}
			event.preventDefault();
			if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
			if (
				target?.parentId !== parentId ||
				target.beforeId !== beforeId ||
				target.onFolder !== onFolder ||
				!!target.bar !== bar ||
				target.edge !== edge
			) {
				target = { parentId, beforeId, onFolder, bar, edge };
			}
		} catch {
			target = null;
		}
	}

	function leaveGroup(event: DragEvent, parentId: string, bar = false) {
		if (target?.parentId !== parentId || !!target.bar !== bar || target.edge) return;
		const group = event.currentTarget as HTMLElement;
		if (event.relatedTarget instanceof Node && group.contains(event.relatedTarget)) return;
		const bounds = group.getBoundingClientRect();
		if (
			event.clientX >= bounds.left &&
			event.clientX <= bounds.right &&
			event.clientY >= bounds.top &&
			event.clientY <= bounds.bottom
		)
			return;
		target = null;
	}

	function leaveTarget(parentId: string, beforeId?: string, edge?: DropEdgePosition) {
		if (
			target?.parentId === parentId &&
			target.beforeId === beforeId &&
			!target.onFolder &&
			!target.bar &&
			target.edge === edge
		) {
			target = null;
		}
	}

	function isAdjacentTarget(parentId: string, beforeId?: string) {
		if (!toolbar || !dragged) return false;
		if (dragged.type === 'folder' && parentId === toolbar.id) return false;
		const folder = findNode(toolbar, parentId);
		const index = beforeId
			? folder?.children?.findIndex((item) => item.id === beforeId)
			: folder?.children?.length;
		if (index === undefined) return false;
		try {
			return getMoveDestination(toolbar, dragged.id, parentId, index) === null;
		} catch {
			return false;
		}
	}

	async function move(parentId: string, beforeId?: string, id = selectedId) {
		if (!toolbar || !id || busy) return;
		error = '';
		busy = true;
		try {
			const folder = findNode(toolbar, parentId);
			if (!folder?.children) throw new Error('The destination folder no longer exists.');
			const index = beforeId
				? folder.children.findIndex((item) => item.id === beforeId)
				: folder.children.length;
			const destination = getMoveDestination(toolbar, id, parentId, index);
			if (destination) await Browser.bookmarks.move(id, destination);
			selectedId = '';
			await load();
		} catch (cause) {
			error = `Unable to move bookmark: ${cause instanceof Error ? cause.message : String(cause)}`;
		} finally {
			busy = false;
			committingDrag = false;
			endDrag();
		}
	}

	function drop(event: DragEvent, parentId: string, beforeId?: string) {
		event.preventDefault();
		event.stopPropagation();
		const id = event.dataTransfer?.getData('text/plain');
		if (id && id === selectedId && dragged?.id === id) {
			committingDrag = true;
			void move(parentId, beforeId, id);
		}
	}

	setContext<BookmarkEditor>(editorContext, {
		get editing() {
			return editing;
		},
		get selectedId() {
			return selectedId;
		},
		get busy() {
			return busy;
		},
		get rootId() {
			return toolbar?.id ?? '';
		},
		get dragged() {
			return dragged;
		},
		get target() {
			return target;
		},
		get addChoiceTarget() {
			return addChoiceOpen ? addTarget : null;
		},
		get addChoiceError() {
			return error;
		},
		select: (id) => {
			selectedId = selectedId === id ? '' : id;
		},
		startDrag: dragStart,
		endDrag,
		hover,
		hoverEdge: (event, parentId, beforeId, edge) =>
			hover(event, parentId, beforeId, false, false, edge),
		leaveTarget,
		hoverBar: (event, beforeId) => {
			if (toolbar) hover(event, toolbar.id, beforeId, false, true);
		},
		dropBar: (event, beforeId) => {
			if (toolbar && target?.bar) drop(event, toolbar.id, beforeId);
		},
		leaveGroup,
		isAdjacentTarget,
		drop,
		move: (parentId, beforeId) => {
			void move(parentId, beforeId);
		},
		add: (parentId, beforeId) => {
			void openAdd(parentId, beforeId);
		},
		chooseAdd: (mode) => {
			void chooseAdd(mode);
		},
		addSeparator: () => {
			void addSeparator();
		},
		editBookmark: (bookmark) => {
			void openEdit(bookmark);
		},
		deleteBookmark: (bookmark) => {
			void deleteBookmark(bookmark);
		},
	});
</script>

<div class="manager">
	<div class="actions">
		{#if editing}
			{#each toggles as toggle (toggle.key)}
				<div class="toggle" role="group" aria-label={toggle.label}>
					<div class="toggle-options">
						{#each toggle.values as value (value)}
							<button
								{...buttonType($settings[toggle.key] === value.value)}
								class="button-background"
								aria-pressed={$settings[toggle.key] === value.value}
								onclick={() =>
									settings.update((current) => ({
										...current,
										[toggle.key]: value.value,
									}))}
							>
								<span>{value.label}</span>
							</button>
						{/each}
					</div>
				</div>
			{/each}
		{/if}
	</div>
	<button
		{...buttonType(true)}
		class="button-background labelled edit-toggle"
		aria-pressed={editing}
		onclick={() => {
			editing = !editing;
			endDrag();
		}}
	>
		<span class="edit-label">{editing ? 'Done' : 'Edit'}</span>
		{#if editing}
			<svg
				xmlns="http://www.w3.org/2000/svg"
				width="16"
				height="16"
				fill="currentColor"
				viewBox="0 0 16 16"
				aria-hidden="true"
			>
				<path
					d="M13.72 4.443a.75.75 0 1 1 1.06 1.06l-6.43 6.43a2.75 2.75 0 0 1-3.888 0L1.22 8.693A.751.751 0 0 1 2.28 7.63l3.241 3.241a1.25 1.25 0 0 0 1.768 0z"
				/>
			</svg>
		{:else}
			<EditIcon />
		{/if}
	</button>

	{#if error && !addTarget && !editedBookmark}
		<p class="error" role="alert">{error}</p>
	{/if}
</div>
<BookmarkEditDialog
	bind:dialog={addDialog}
	bind:titleInput
	bind:title
	bind:url
	mode={addMode}
	dialogTitle={addDialogTitle}
	{error}
	{busy}
	{editedBookmark}
	onSubmit={createBookmark}
	onClose={closeAdd}
	onDismiss={() => {
		addTarget = null;
		addChoiceOpen = false;
		editedBookmark = null;
	}}
	onChooseAdd={chooseAdd}
	onAddSeparator={addSeparator}
	onDelete={(bookmark, closeDialog) => void deleteBookmark(bookmark, closeDialog)}
	{buttonType}
/>
<svelte:window
	ondrag={trackPointer}
	ondragend={endDrag}
	ondragover={() => {
		// Targets stop propagation, so this is a hover outside any target
		if (dragged) target = null;
	}}
	ondragovercapture={trackPointer}
	ondragentercapture={trackPointer}
	onpointerdowncapture={dismissAddChoices}
	onkeydown={dismissAddChoicesOnEscape}
/>
{#if dragged}
	<div
		class="ghost"
		popover="manual"
		use:aboveDialogs
		style:left="{pointer.x - grab.x}px"
		style:top="{pointer.y - grab.y}px"
		style:width={grab.width ? `${grab.width}px` : undefined}
	>
		<DragPreview bookmark={dragged} resting />
	</div>
{/if}
{@render children()}

<style>
	.manager {
		position: relative;
		z-index: 1;
		color: var(--newtab-bm--foreground-color);
		font:
			14px system-ui,
			sans-serif;
	}

	.actions {
		display: flex;
		position: absolute;
		top: 0;
		right: 0;
		left: 0;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
		padding: 1rem;
		pointer-events: none;
		font-weight: 500;

		> * {
			pointer-events: auto;
		}
	}

	/* Firefox Nova new tab's .open-customization-button */
	.button-background.edit-toggle {
		position: fixed;
		right: var(--space-large);
		bottom: var(--space-large);
		/* Pin the icon to one edge so it only moves one way while the label expands. */
		--edit-toggle-icon-inset: calc(
			(var(--button-size-icon) - var(--icon-size)) / 2 - var(--border-width)
		);
		justify-content: flex-end;
		gap: 0;
		z-index: 2;
		transition: none;
		padding-inline: 0 var(--edit-toggle-icon-inset);
		min-width: var(--button-size-icon);
		max-width: var(--button-size-icon);
		height: var(--button-size-icon);
		overflow: hidden;

		&[aria-pressed='true'] {
			flex-direction: row-reverse;
			padding-inline: var(--edit-toggle-icon-inset) 0;
		}

		.edit-label {
			opacity: 0;
			max-width: 0;
			overflow: hidden;
			white-space: nowrap;
		}

		/* Firefox targets ::part(button) of moz-button; here the native button is that part.
		   Its activation-window-variant-a/b classes come from a new tab experiment pref and have no equivalent. */
		&:is(:hover, :focus-within, [aria-pressed='true']) {
			gap: var(--space-small);
			padding: var(--space-small) var(--space-large);
			max-width: calc(
				30ch + var(--icon-size-medium) + var(--space-small) + var(--space-large) * 2
			);

			.edit-label {
				opacity: 1;
				max-width: 30ch;
			}
		}

		@media (prefers-reduced-motion: no-preference) {
			transition:
				max-width 0.3s ease,
				padding 0.3s ease,
				gap 0.3s ease;

			.edit-label {
				transition:
					opacity 0.3s ease,
					max-width 0.3s ease;
			}
		}
	}
	.toggle {
		--segmented-control-border: var(--border-width) solid var(--segmented-control-border-color);
		--segmented-control-border-radius: calc(
			var(--button-border-radius) + var(--focus-outline-width) + var(--focus-outline-offset) +
				var(--border-width)
		);
		--segmented-control-padding: var(--space-xsmall);

		display: block;
		box-sizing: border-box;
		border: var(--segmented-control-border);
		border-radius: var(--segmented-control-border-radius);
		padding: var(--segmented-control-padding);
		width: fit-content;
		max-width: 100%;
		color-scheme: var(--editor-color-scheme, light dark);
	}
	.toggle-options {
		display: flex;
		column-gap: var(--space-xsmall);
		flex-wrap: nowrap;

		button {
			flex-grow: 1;
			border-color: transparent;
			padding-inline: 1em;
			min-width: 0;
		}

		span {
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
		}
	}

	.error {
		margin: 4.5rem auto 1rem;
		border: 1px solid var(--newtab-bm--border-color);
		border-radius: 10px;
		background: var(--newtab-bm--background-color);
		padding: 1rem;
		max-width: 720px;
	}

	.error {
		color: #b42318;
	}

	.ghost {
		position: fixed;
		z-index: 2147483647;
		margin: 0;
		inset: auto;
		border: 0;
		background: transparent;
		padding: 0;
		height: auto;
		overflow: visible;
		pointer-events: none;
		color: inherit;
	}
</style>
