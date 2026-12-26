import { connectToDatabase } from '@/lib/db/connection';
import User from '@/models/User';
import { hashPassword } from '@/lib/auth/password';

/**
 * Ensures at least one initial shared business account exists in the database.
 * If no users exist, seeds the default business login.
 */
export async function ensureDefaultUser() {
  await connectToDatabase();

  const userCount = await User.countDocuments();
  if (userCount === 0) {
    const username = process.env.INITIAL_ADMIN_USERNAME?.trim().toLowerCase();
    const password = process.env.INITIAL_ADMIN_PASSWORD;
    if (!username || !password) {
      throw new Error('Initial business login is not configured. Set INITIAL_ADMIN_USERNAME and INITIAL_ADMIN_PASSWORD before first login.');
    }
    if (password.length < 12 || password === 'timber_admin_2026') {
      throw new Error('Initial password must be a new password of at least 12 characters.');
    }
    const passwordHash = await hashPassword(password);
    await User.create({
      name: 'Timber Business Owner',
      username,
      passwordHash,
      role: 'owner',
      isActive: true,
    });
    console.info('[AUTH SEED] Initial business account created.');
  }
}
