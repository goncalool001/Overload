import type { VercelRequest, VercelResponse } from '@vercel/node';
import { serveHevy } from '../_serve.js';

export default (req: VercelRequest, res: VercelResponse) => serveHevy(req, res, 'measurements');
