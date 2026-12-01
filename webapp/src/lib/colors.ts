import { writable, type Writable } from 'svelte/store';

export type ColorScheme = 'dark' | 'light' | 'unset';

// Create a writable store for Firefox with initial value 'unset'
export const colorScheme: Writable<ColorScheme> = writable('unset');
