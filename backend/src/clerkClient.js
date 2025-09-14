// src/clerkClient.js
import { createClerkClient } from '@clerk/backend';
import { ENV } from './config/env.js';

export const clerk = createClerkClient({ secretKey: ENV.CLERK_SECRET_KEY });
