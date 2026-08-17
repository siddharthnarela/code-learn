/**
 * Generate a bcrypt hash for the admin password.
 *
 * Usage:
 *   node src/utils/genAdminHash.js "your-admin-password"
 *
 * Copy the printed hash into ADMIN_PASSWORD_HASH in your .env.
 * The plaintext password is never stored anywhere.
 */
const bcrypt = require('bcryptjs');

const password = process.argv[2];
if (!password) {
  console.error('Usage: node src/utils/genAdminHash.js "<password>"');
  process.exit(1);
}

const hash = bcrypt.hashSync(password, 10);
console.log('\nADMIN_PASSWORD_HASH=' + hash + '\n');
