import { config } from 'dotenv';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { z } from 'zod';

// Load .env from the project root (one level above /server)
const __dirname = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(__dirname, '../../../.env') });

// Validate required env variables at startup
const schema = z.object({
  OLOSTEP_API_KEY:       z.string().min(1),
  GEMINI_API_KEY:        z.string().min(1),
  MONGODB_URI:           z.string().min(1),
  PORT:                  z.coerce.number().default(4000),
  GEMINI_MODEL:          z.string().default('gemini-2.5-flash'),
  GEMINI_FALLBACK_MODEL: z.string().default('gemini-2.0-flash'),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error('Missing env variables:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
