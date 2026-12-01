<script lang="ts">
	import { colorScheme } from './colors';
	import type { FaviconedBookmark } from './bookmarks';
	import CloseIcon from './icons/CloseIcon.svelte';
	import DeleteIcon from './icons/DeleteIcon.svelte';
	import { tryToGetFavicon } from './favicons';

	interface Props {
		dialog?: HTMLDialogElement | null;
		titleInput?: HTMLInputElement | null;
		title?: string;
		url?: string;
		mode: 'choose' | 'bookmark' | 'group';
		dialogTitle: string;
		error: string;
		busy: boolean;
		editedBookmark: FaviconedBookmark | null;
		onSubmit: (event: SubmitEvent) => void;
		onClose: () => void;
		onDismiss: () => void;
		onChooseAdd: (mode: 'bookmark' | 'group') => void;
		onAddSeparator: () => void;
		onDelete: (bookmark: FaviconedBookmark, closeDialog: boolean) => void;
		buttonType: (primary: boolean) => Record<string, string>;
	}

	let {
		dialog = $bindable(null),
		titleInput = $bindable(null),
		title = $bindable(''),
		url = $bindable(''),
		mode,
		dialogTitle,
		error,
		busy,
		editedBookmark,
		onSubmit,
		onClose,
		onDismiss,
		onChooseAdd,
		onAddSeparator,
		onDelete,
		buttonType,
	}: Props = $props();

	const themeClasses = $derived({
		light: $colorScheme === 'light',
		dark: $colorScheme === 'dark',
	});

	let urlFavicon: string | null = $state(null);
	let selectOnMouseUp = false;

	// Look up the typed URL's favicon after typing pauses.
	$effect(() => {
		const value = url;
		urlFavicon = null;
		let parsed: URL;
		try {
			parsed = new URL(value);
		} catch {
			return;
		}
		if (!/^https?:$/.test(parsed.protocol) || !parsed.hostname.includes('.')) return;
		let cancelled = false;
		const timer = setTimeout(() => {
			tryToGetFavicon(value).then((favicon) => {
				if (!cancelled) urlFavicon = favicon;
			});
		}, 400);
		return () => {
			cancelled = true;
			clearTimeout(timer);
		};
	});

	// Select the whole URL on focus without collapsing the selection on click.
	function selectUrl(event: FocusEvent) {
		(event.currentTarget as HTMLInputElement).select();
		selectOnMouseUp = true;
	}

	function keepUrlSelection(event: MouseEvent) {
		if (selectOnMouseUp) event.preventDefault();
		selectOnMouseUp = false;
	}
</script>

<dialog bind:this={dialog} class={['add-dialog', themeClasses]} onclose={onDismiss}>
	<header class="popup-header">
		<h2 class="popup-title">{dialogTitle}</h2>
		<button
			type="button"
			class="popup-close"
			aria-label="Close"
			title="Close"
			onclick={onClose}
		>
			<CloseIcon />
		</button>
	</header>
	<form onsubmit={onSubmit}>
		{#if error}<p class="form-error" role="alert">{error}</p>{/if}
		{#if mode === 'choose'}
			<div class="choices">
				<button
					type="button"
					class="button-background"
					disabled={busy}
					onclick={() => onChooseAdd('group')}
				>
					Add Group
				</button>
				<button
					type="button"
					class="button-background"
					disabled={busy}
					onclick={() => onChooseAdd('bookmark')}
				>
					Add Bookmark
				</button>
				<button
					type="button"
					class="button-background"
					disabled={busy}
					onclick={onAddSeparator}
				>
					Add Separator
				</button>
			</div>
		{:else}
			<div class="fields">
				{#if mode === 'bookmark'}
					<div class="favicon-slot" aria-hidden="true">
						<img
							src={urlFavicon ?? 'favicons/globe-24.svg'}
							alt=""
							class:fallback={!urlFavicon}
						/>
					</div>
				{/if}
				<label class="field">
					<span>Title:</span>
					<input bind:this={titleInput} bind:value={title} required />
				</label>
				{#if mode === 'bookmark'}
					<label class="field">
						<span>URL:</span>
						<input
							bind:value={url}
							type="url"
							required
							onfocus={selectUrl}
							onmouseup={keepUrlSelection}
							onblur={() => (selectOnMouseUp = false)}
						/>
					</label>
				{/if}
			</div>
			<div class="buttons">
				{#if editedBookmark}
					<button
						type="button"
						class="button-background delete-bookmark icon-expand"
						aria-label={mode === 'group' ? 'Delete group' : 'Delete bookmark'}
						disabled={busy}
						onclick={() => onDelete(editedBookmark!, true)}
					>
						<span class="delete-label">Delete</span>
						<DeleteIcon />
					</button>
				{/if}
				<button {...buttonType(true)} class="button-background" disabled={busy}>
					{editedBookmark ? 'Save' : 'Add'}
				</button>
			</div>
		{/if}
	</form>
</dialog>

<style>
	.add-dialog {
		--field-border: var(--popup-inner-border-color);
		position: relative;
		padding: 0;
		font: var(--editor-font-size) var(--editor-font);

		&[open] {
			display: flex;
			flex-direction: column;
			overflow: hidden;
		}

		&:focus-within {
			outline: none;
		}

		form {
			display: flex;
			flex-direction: column;
			gap: 1.5rem;
			padding: 1.25rem 1.5rem;
		}

		.form-error {
			margin: 0;
			color: #b42318;
			overflow-wrap: anywhere;
		}

		.fields {
			--field-label-width: 3em;
			--field-gap: 8px;
			--field-input-start: calc(var(--field-label-width) + var(--field-gap));
			display: grid;
			grid-template-columns: minmax(0, 1fr);
			align-items: center;
			gap: 0.75rem;
		}

		.choices {
			display: flex;
			flex-wrap: wrap;
			justify-content: center;
			gap: 0.75rem;
		}

		.favicon-slot {
			display: flex;
			justify-content: center;
			align-items: center;
			box-sizing: border-box;
			margin-inline-start: var(--field-input-start);
			border: 1px solid var(--field-border);
			border-radius: 16px;
			width: var(--top-site-tile-size);
			height: var(--top-site-tile-size);

			img {
				border-radius: 3px;
				width: 32px;
				height: 32px;
			}

			img.fallback {
				opacity: 0.15;
			}
		}

		&.dark .favicon-slot img.fallback {
			filter: invert(1);
		}

		&:not(.light):not(.dark) .favicon-slot img.fallback {
			@media (prefers-color-scheme: dark) {
				filter: invert(1);
			}
		}

		label.field {
			display: flex;
			align-items: center;
			gap: var(--field-gap);

			span {
				flex: 0 0 var(--field-label-width);
			}

			input {
				flex: 1;
				box-sizing: border-box;
				border: 1px solid var(--field-border);
				border-radius: 12px;
				background-color: light-dark(#fff, #252428);
				padding: 8px;
				min-width: 0;
				height: 36px;
				color: light-dark(#180e30, #f2f0f8);
				font: inherit;

				&:focus,
				&:user-invalid {
					outline: var(--editor-focus-outline);
					outline-offset: -1px;
					border-color: transparent;
				}

				&:user-invalid {
					outline-color: light-dark(#c52d4f, #ffb6bf);
				}
			}
		}
	}

	.buttons {
		display: flex;
		flex-wrap: wrap;
		justify-content: flex-end;
		gap: 0.5rem;
	}

	.delete-bookmark {
		--delete-color: light-dark(#a5192e, #ff8998);
		--button-border-color: var(--delete-color);
		--button-border: var(--border-width) solid var(--button-border-color);
		--button-border-color-hover: var(--delete-color);
		--button-border-color-active: var(--delete-color);
		--button-text-color: var(--delete-color);
		--button-text-color-hover: var(--delete-color);
		--button-text-color-active: var(--delete-color);
		--button-background-color-hover: color-mix(in srgb, var(--delete-color) 15%, transparent);
		--button-background-color-active: color-mix(in srgb, var(--delete-color) 25%, transparent);
	}

	.button-background.delete-bookmark.icon-expand {
		justify-content: center;
		gap: 0;
		padding: 0;
		min-width: var(--button-size-icon);
		max-width: var(--button-size-icon);
		height: var(--button-size-icon);
		overflow: hidden;

		.delete-label {
			opacity: 0;
			max-width: 0;
			overflow: hidden;
			white-space: nowrap;
		}

		&:is(:hover, :focus-within) {
			gap: var(--space-small);
			padding: var(--space-small) var(--space-large);
			max-width: calc(
				30ch + var(--icon-size-medium) + var(--space-small) + var(--space-large) * 2
			);

			.delete-label {
				opacity: 1;
				max-width: 30ch;
			}
		}

		@media (prefers-reduced-motion: no-preference) {
			transition:
				background-color 0.12s ease,
				max-width 0.3s ease,
				padding 0.3s ease,
				gap 0.3s ease;

			.delete-label {
				transition:
					opacity 0.3s ease,
					max-width 0.3s ease;
			}
		}
	}
</style>
