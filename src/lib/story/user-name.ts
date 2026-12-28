// The name that {{user}} stands for in stories: one for every story and
// companion. Node-tested module: no $lib imports.
import { STORY_USER } from '../db/storage-inventory.ts';

const clean = (value: string) => value.replace(/[{}<>\r\n]/g, '').slice(0, 40);

export function storyUserName(): string {
	try {
		return clean(localStorage.getItem(STORY_USER) ?? '').trim();
	} catch {
		return '';
	}
}

export function setStoryUserName(value: string) {
	try {
		localStorage.setItem(STORY_USER, clean(value));
	} catch {
		// No storage: stories keep calling them "you".
	}
}
