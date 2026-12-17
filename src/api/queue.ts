import axios from 'axios';

import type { QueueItClientConfig } from '../types/queue';

/** Queue-it's client-side integration config for customer "more" (what the web's JS client runs). */
const QUEUE_IT_CONFIG_URL = 'https://assets.queue-it.net/more/integrationconfig/javascript/queueclientConfig.js';

// The file is a script: `window.queueit_clientside_config={...};QueueIt.Javascript...`.
const CONFIG_ASSIGNMENT = /queueit_clientside_config\s*=\s*/;

/** Extracts the JSON object literal that follows the assignment. */
function extractConfigJson(script: string): string {
  const match = CONFIG_ASSIGNMENT.exec(script);
  if (!match) throw new Error('queue-it config: assignment not found');
  const start = match.index + match[0].length;
  let depth = 0;
  let inString = false;
  for (let i = start; i < script.length; i++) {
    const c = script[i];
    if (inString) {
      if (c === '\\') i++;
      else if (c === '"') inString = false;
    } else if (c === '"') inString = true;
    else if (c === '{') depth++;
    else if (c === '}' && --depth === 0) return script.slice(start, i + 1);
  }
  throw new Error('queue-it config: unterminated object');
}

/**
 * Fetches Queue-it's integration config. Plain axios, not httpClient: it's a
 * Queue-it asset, so the user's more.com token isn't sent to it.
 */
export const fetchQueueItConfig = async (): Promise<QueueItClientConfig> => {
  const response = await axios.get<string>(QUEUE_IT_CONFIG_URL, {
    responseType: 'text',
    // The config changes when an on-sale is set up; don't let a cache hide it.
    headers: { 'Cache-Control': 'no-cache' },
    timeout: 15000,
    transformResponse: (data) => data,
  });
  return JSON.parse(extractConfigJson(response.data));
};
