type PopupMode = 'modal' | 'popover' | 'non-modal';

interface PopupEntry {
	dialog: HTMLDialogElement;
	mode: PopupMode;
	originalParent?: Node;
	originalNextSibling?: Node | null;
}

export const popupLayerContext = 'popupLayer';

const openPopups: PopupEntry[] = [];
const popupDrags = new WeakMap<
	HTMLDialogElement,
	{
		pointerId: number;
		startX: number;
		startY: number;
		left: number;
		top: number;
	}
>();
const popupDragHandlers = new WeakMap<
	HTMLDialogElement,
	{ move: (event: PointerEvent) => void; stop: (event: PointerEvent) => void }
>();
const popupListeners = new WeakMap<
	HTMLDialogElement,
	{
		cancel: EventListener;
		close: EventListener;
		toggle: EventListener;
		pointerdown: EventListener;
	}
>();

function positionPopup(dialog: HTMLDialogElement) {
	dialog.style.position = 'fixed';
	dialog.style.inset = 'auto';
	dialog.style.left = '50%';
	dialog.style.top = '50%';
	dialog.style.right = 'auto';
	dialog.style.bottom = 'auto';
	dialog.style.transform = 'translate(-50%, -50%)';
	dialog.style.margin = '0';
}

function updatePopupOrder() {
	openPopups.forEach(({ dialog }, index) => {
		dialog.style.zIndex = String(1000 + index);
	});
}

function stopPopupDrag(dialog: HTMLDialogElement, event?: PointerEvent) {
	const drag = popupDrags.get(dialog);
	if (!drag || (event && event.pointerId !== drag.pointerId)) return;
	const handlers = popupDragHandlers.get(dialog);
	if (handlers) {
		window.removeEventListener('pointermove', handlers.move);
		window.removeEventListener('pointerup', handlers.stop);
		window.removeEventListener('pointercancel', handlers.stop);
	}
	popupDrags.delete(dialog);
	dialog.style.cursor = 'grab';
	if (dialog.hasPointerCapture(drag.pointerId)) dialog.releasePointerCapture(drag.pointerId);
}

function startPopupDrag(dialog: HTMLDialogElement, event: PointerEvent) {
	const target = event.target;
	if (
		event.button !== 0 ||
		!(target instanceof Element) ||
		target.closest('dialog') !== dialog ||
		target.closest(
			'button, a, input, select, textarea, [contenteditable="true"], [data-drag-handle], [draggable="true"]'
		)
	)
		return;

	const bounds = dialog.getBoundingClientRect();
	const drag = {
		pointerId: event.pointerId,
		startX: event.clientX,
		startY: event.clientY,
		left: bounds.left,
		top: bounds.top,
	};
	popupDrags.set(dialog, drag);
	dialog.style.left = `${bounds.left}px`;
	dialog.style.top = `${bounds.top}px`;
	dialog.style.transform = 'none';
	dialog.style.cursor = 'grabbing';
	dialog.setPointerCapture(event.pointerId);
	let handlers = popupDragHandlers.get(dialog);
	if (!handlers) {
		handlers = {
			move: (moveEvent) => {
				const activeDrag = popupDrags.get(dialog);
				if (!activeDrag || moveEvent.pointerId !== activeDrag.pointerId) return;
				const left = activeDrag.left + moveEvent.clientX - activeDrag.startX;
				const top = activeDrag.top + moveEvent.clientY - activeDrag.startY;
				dialog.style.left = `${Math.max(0, Math.min(left, window.innerWidth - dialog.offsetWidth))}px`;
				dialog.style.top = `${Math.max(0, Math.min(top, window.innerHeight - dialog.offsetHeight))}px`;
			},
			stop: (stopEvent) => stopPopupDrag(dialog, stopEvent),
		};
		popupDragHandlers.set(dialog, handlers);
	}
	window.addEventListener('pointermove', handlers.move);
	window.addEventListener('pointerup', handlers.stop);
	window.addEventListener('pointercancel', handlers.stop);
	event.preventDefault();
}

function closePopupsFrom(index: number) {
	const closing = openPopups.splice(index);
	for (const entry of closing.reverse()) {
		const { dialog } = entry;
		stopPopupDrag(dialog);
		if (entry.mode === 'popover') {
			if (dialog.matches(':popover-open')) dialog.hidePopover();
			dialog.removeAttribute('popover');
		} else if (dialog.open) {
			dialog.close();
		}
		if (entry.originalParent) {
			const nextSibling =
				entry.originalNextSibling?.parentNode === entry.originalParent
					? entry.originalNextSibling
					: null;
			entry.originalParent.insertBefore(dialog, nextSibling);
		}
	}
	updatePopupOrder();
	if (openPopups.length === 0) {
		document.removeEventListener('click', closeOnOutsideClick, true);
		document.removeEventListener('keydown', closeOnEscape, true);
	}
}

function removePopup(dialog: HTMLDialogElement) {
	const index = openPopups.findIndex((entry) => entry.dialog === dialog);
	if (index >= 0) closePopupsFrom(index);
}

function closeOnOutsideClick(event: MouseEvent) {
	const entry = openPopups.at(-1);
	if (!entry) return;
	const { dialog } = entry;
	if (event.target instanceof Node && dialog.contains(event.target)) {
		if (event.target !== dialog) return;
		const bounds = dialog.getBoundingClientRect();
		if (
			event.clientX >= bounds.left &&
			event.clientX <= bounds.right &&
			event.clientY >= bounds.top &&
			event.clientY <= bounds.bottom
		)
			return;
	}
	event.preventDefault();
	event.stopImmediatePropagation();
	closePopup(dialog);
}

function closeOnEscape(event: KeyboardEvent) {
	if (event.key !== 'Escape') return;
	const entry = openPopups.at(-1);
	if (!entry || entry.mode === 'modal') return;
	event.preventDefault();
	event.stopImmediatePropagation();
	closePopup(entry.dialog);
}

export function showPopup(
	dialog: HTMLDialogElement,
	{ modal = true, host }: { modal?: boolean; host?: HTMLElement | null } = {}
) {
	if (openPopups.some((entry) => entry.dialog === dialog)) return;
	const alreadyPopoverOpen =
		typeof dialog.hidePopover === 'function' && dialog.matches(':popover-open');
	if (dialog.open || alreadyPopoverOpen) {
		throw new Error('Cannot open a popup that is already open outside the popup manager.');
	}

	if (!popupListeners.has(dialog)) {
		const listeners = {
			cancel: (event: Event) => {
				event.preventDefault();
				closePopup(dialog);
			},
			close: () => removePopup(dialog),
			toggle: (event: Event) => {
				if ((event as ToggleEvent).newState === 'closed') removePopup(dialog);
			},
			pointerdown: (event: Event) => startPopupDrag(dialog, event as PointerEvent),
		};
		popupListeners.set(dialog, listeners);
		dialog.addEventListener('cancel', listeners.cancel);
		dialog.addEventListener('close', listeners.close);
		dialog.addEventListener('toggle', listeners.toggle);
		dialog.addEventListener('pointerdown', listeners.pointerdown);
	}

	const wasEmpty = openPopups.length === 0;
	positionPopup(dialog);
	dialog.style.cursor = 'grab';
	const entry: PopupEntry = {
		dialog,
		mode: modal ? 'modal' : typeof dialog.showPopover === 'function' ? 'popover' : 'non-modal',
	};
	if (modal) {
		dialog.showModal();
	} else if (entry.mode === 'popover') {
		dialog.setAttribute('popover', 'manual');
		dialog.showPopover();
	} else {
		if (!host) throw new Error('A popup layer is required for non-modal popups.');
		entry.originalParent = dialog.parentNode ?? undefined;
		entry.originalNextSibling = dialog.nextSibling;
		host.append(dialog);
		dialog.show();
	}
	openPopups.push(entry);
	updatePopupOrder();
	if (wasEmpty) {
		document.addEventListener('click', closeOnOutsideClick, true);
		document.addEventListener('keydown', closeOnEscape, true);
	}
}

export function closePopup(dialog: HTMLDialogElement) {
	const index = openPopups.findIndex((entry) => entry.dialog === dialog);
	if (index >= 0) {
		closePopupsFrom(index);
	} else if (dialog.open) {
		dialog.close();
	} else if (typeof dialog.hidePopover === 'function' && dialog.matches(':popover-open')) {
		dialog.hidePopover();
		dialog.removeAttribute('popover');
	}
}
