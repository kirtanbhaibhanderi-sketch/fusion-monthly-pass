const { createSession, getSession } = require('./src/lib/auth');
const { cookies } = require('next/headers');

// We can't easily mock next/headers outside of Next.js runtime.
