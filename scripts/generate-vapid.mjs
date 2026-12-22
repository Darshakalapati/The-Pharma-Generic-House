/**
 * Print a fresh VAPID key pair for the admin web-push channel.
 *
 *   node scripts/generate-vapid.mjs
 *
 * Copy the four lines it prints into .env.local (and into the Vercel project
 * settings). The public key is needed twice — once for the server to sign
 * with, once exposed to the browser so it can subscribe.
 *
 * Regenerating the pair invalidates every saved subscription: each phone has
 * to press "Enable on this phone" again.
 *
 * web-push is an ESM package with named exports and no default export, so it
 * is imported by name — `import webpush from 'web-push'` would throw.
 */
import { generateVAPIDKeys } from 'web-push';

const { publicKey, privateKey } = generateVAPIDKeys();

console.log('');
console.log('VAPID_PUBLIC_KEY=' + publicKey);
console.log('NEXT_PUBLIC_VAPID_PUBLIC_KEY=' + publicKey);
console.log('VAPID_PRIVATE_KEY=' + privateKey);
console.log('VAPID_SUBJECT=mailto:usalapati@yahoo.com');
console.log('');
