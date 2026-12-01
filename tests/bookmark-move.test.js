import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { getMoveDestination } from '../webapp/src/lib/bookmark-move.js';

const toolbar = {
	id: 'toolbar',
	title: 'Toolbar',
	children: [
		{ id: 'a', title: 'A', url: 'https://a.example/' },
		{ id: 'b', title: 'B', url: 'https://b.example/' },
		{
			id: 'folder',
			title: 'Folder',
			children: [{ id: 'nested', title: 'Nested', children: [] }],
		},
	],
};

test('calculates positions within the same folder after removal', () => {
	assert.deepEqual(getMoveDestination(toolbar, 'a', 'toolbar', 2), {
		parentId: 'toolbar',
		index: 1,
	});
	assert.deepEqual(getMoveDestination(toolbar, 'b', 'toolbar', 0), {
		parentId: 'toolbar',
		index: 0,
	});
	assert.equal(getMoveDestination(toolbar, 'a', 'toolbar', 0), null);
	assert.equal(getMoveDestination(toolbar, 'a', 'toolbar', 1), null);
});

test('moves into an empty nested folder', () => {
	assert.deepEqual(getMoveDestination(toolbar, 'a', 'nested', 0), {
		parentId: 'nested',
		index: 0,
	});
});

test('rejects invalid destinations and folder cycles', () => {
	assert.throws(() => getMoveDestination(toolbar, 'folder', 'nested', 0), /cannot be moved/);
	assert.throws(() => getMoveDestination(toolbar, 'a', 'missing', 0), /no longer exists/);
	assert.throws(() => getMoveDestination(toolbar, 'a', 'toolbar', 4), /invalid/);
});
