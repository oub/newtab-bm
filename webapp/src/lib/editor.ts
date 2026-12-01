import type { FaviconedBookmark } from './bookmarks';

export type DropEdgePosition = 'left' | 'right' | 'full';

export interface DragTarget {
	parentId: string;
	beforeId?: string;
	onFolder: boolean;
	/** Reorder bar between top-level groups */
	bar?: boolean;
	edge?: DropEdgePosition;
}

export interface BookmarkEditor {
	readonly editing: boolean;
	readonly selectedId: string;
	readonly busy: boolean;
	readonly rootId: string;
	readonly dragged: FaviconedBookmark | null;
	readonly target: DragTarget | null;
	readonly addChoiceTarget: { parentId: string; beforeId?: string } | null;
	readonly addChoiceError: string;
	select(id: string): void;
	startDrag(event: DragEvent, bookmark: FaviconedBookmark): void;
	endDrag(): void;
	hover(event: DragEvent, parentId: string, beforeId?: string, onFolder?: boolean): void;
	hoverEdge(
		event: DragEvent,
		parentId: string,
		beforeId: string | undefined,
		edge: DropEdgePosition
	): void;
	leaveTarget(parentId: string, beforeId?: string, edge?: DropEdgePosition): void;
	hoverBar(event: DragEvent, beforeId?: string): void;
	dropBar(event: DragEvent, beforeId?: string): void;
	leaveGroup(event: DragEvent, parentId: string, bar?: boolean): void;
	isAdjacentTarget(parentId: string, beforeId?: string): boolean;
	drop(event: DragEvent, parentId: string, beforeId?: string): void;
	move(parentId: string, beforeId?: string): void;
	add(parentId: string, beforeId?: string): void;
	chooseAdd(mode: 'bookmark' | 'group'): void;
	addSeparator(): void;
	editBookmark(bookmark: FaviconedBookmark): void;
	deleteBookmark(bookmark: FaviconedBookmark): void;
}

export const editorContext = 'bookmarkEditor';
