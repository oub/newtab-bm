import { writable, type Writable } from 'svelte/store';

export type HeaderSettings = 'always' | 'never';
export type LabelsSettings = 'always' | 'hover' | 'never';

const STORAGE_KEY = 'newtab-settings';

const storedSettings = localStorage.getItem(STORAGE_KEY);

const initialSettings = storedSettings
	? JSON.parse(storedSettings)
	: { headers: 'always', labels: 'always' };

export let settings: Writable<{
	headers: HeaderSettings;
	labels: LabelsSettings;
}> = writable(initialSettings);

settings.subscribe((value) => {
	localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
});
