import { WarframePlatform, WORLDSTATE_ENDPOINTS } from "./constants";
import { parseWorldstate } from "./parsers";
import type { FetchWorldstateOptions, ParsedWorldstate } from "./types";

export async function fetchWorldstateRaw(
	options: FetchWorldstateOptions = {},
): Promise<string> {
	const {
		platform = WarframePlatform.PC,
		endpoint = WORLDSTATE_ENDPOINTS[platform],
		fetchImpl = fetch,
		requestInit,
	} = options;

	const response = await fetchImpl(endpoint, requestInit);
	if (!response.ok) {
		throw new Error(`Failed to fetch worldstate: HTTP ${response.status}`);
	}

	return response.text();
}

export async function fetchAndParseWorldstate(
	options: FetchWorldstateOptions = {},
): Promise<ParsedWorldstate> {
	const raw = await fetchWorldstateRaw(options);
	return parseWorldstate(raw);
}
