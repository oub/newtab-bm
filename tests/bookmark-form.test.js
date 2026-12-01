import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { validateBookmarkForm } from '../webapp/src/lib/bookmark-form.js';

test('normalizes group titles without requiring a URL', () => {
	assert.deepEqual(validateBookmarkForm('group', '  News  ', 'not a URL'), {
		valid: true,
		value: { mode: 'group', title: 'News' },
	});
	assert.deepEqual(validateBookmarkForm('group', '  ', ''), {
		valid: false,
		error: 'Enter a name for the group.',
	});
});

test('validates bookmark URLs before titles and normalizes valid input', () => {
	assert.deepEqual(validateBookmarkForm('bookmark', '', 'not a URL'), {
		valid: false,
		error: 'Enter a valid HTTP or HTTPS URL.',
	});
	assert.deepEqual(validateBookmarkForm('bookmark', '', 'https://example.com'), {
		valid: false,
		error: 'Enter a title for the bookmark.',
	});
	assert.deepEqual(validateBookmarkForm('bookmark', '  Example  ', 'https://example.com'), {
		valid: true,
		value: {
			mode: 'bookmark',
			title: 'Example',
			url: 'https://example.com/',
		},
	});
});

test('rejects non-HTTP bookmark URLs', () => {
	assert.deepEqual(validateBookmarkForm('bookmark', 'Example', 'javascript:alert(1)'), {
		valid: false,
		error: 'Enter a valid HTTP or HTTPS URL.',
	});
});
