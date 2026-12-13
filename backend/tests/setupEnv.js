require('dotenv').config({ quiet: true });

// Fallback so tests never depend on a developer's local secret.
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret';
process.env.JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '30d';