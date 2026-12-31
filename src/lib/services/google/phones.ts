// Google's contacts MCP server only returns names and emails, so phone numbers
// are asked to the People API directly, with the same read permission.
// Node-tested module: no $lib imports.

export const PHONE_TOOL = 'search_contact_phones';
export const PHONE_TOOL_INFO = {
	name: PHONE_TOOL,
	description: "Look up the phone numbers of the user's Google contacts by name. Use it whenever a phone number is asked for.",
	inputSchema: {
		type: 'object' as const,
		properties: { query: { type: 'string' as const, description: 'Name of the contact' } },
		required: ['query']
	}
};

export const isContactsServer = (url = '') => url.startsWith('https://people.googleapis.com/');

interface Person {
	names?: { displayName?: string }[];
	phoneNumbers?: { value?: string; type?: string }[];
	emailAddresses?: { value?: string }[];
}

export async function searchPhones(
	fetchImpl: (url: string, init: RequestInit) => Promise<Response>,
	token: string,
	query: string
): Promise<string> {
	async function search(text: string) {
		const url = new URL('https://people.googleapis.com/v1/people:searchContacts');
		url.searchParams.set('query', text);
		url.searchParams.set('readMask', 'names,phoneNumbers,emailAddresses');
		url.searchParams.set('pageSize', '30');
		const response = await fetchImpl(url.toString(), {
			headers: { Authorization: `Bearer ${token}` },
			redirect: 'error'
		});
		const body = await response.json();
		if (!response.ok) throw new Error(body?.error?.message ?? `Google error ${response.status}`);
		return (body.results ?? []) as { person?: Person }[];
	}
	// Google asks for an empty search first, to refresh its contact index.
	await search('');
	const found = (await search(query)).map(({ person }) => ({
		name: person?.names?.[0]?.displayName ?? '',
		phones: (person?.phoneNumbers ?? []).map((phone) => ({ number: phone.value ?? '', type: phone.type })),
		emails: (person?.emailAddresses ?? []).map((email) => email.value)
	}));
	return found.length ? JSON.stringify(found) : 'No saved contact matches that name.';
}
