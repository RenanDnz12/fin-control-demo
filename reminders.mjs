import { getStore } from '@netlify/blobs';
import { setPlatform } from '../../server/shared.mjs';
import { runReminders } from '../../server/reminders.mjs';

setPlatform({ env: () => process.env, store: () => getStore({ name: 'fincontrol', consistency: 'strong' }) });
export default async () => new Response(await runReminders());
export const config = { schedule: '*/5 * * * *' };
