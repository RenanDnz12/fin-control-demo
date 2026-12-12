import { getStore } from '@netlify/blobs';
import { setPlatform } from '../../server/shared.mjs';
import { handleApi } from '../../server/api.mjs';

setPlatform({ env: () => process.env, store: () => getStore({ name: 'fincontrol', consistency: 'strong' }) });
export default (req) => handleApi(req);
export const config = { path: '/api/*' };
