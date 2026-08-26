import { connectToDatabase } from '@/lib/db/connection';
import User from '@/models/User';
import { hashPassword } from '@/lib/auth/password';

export const DEFAULT_ADMIN_USERNAME = 'admin';
export const DEFAULT_ADMIN_PASSWORD = 'timber_admin_2026';

/**
 * Ensures at least one initial shared business account exists in the database.
 * If no users exist, seeds the default business login.
 */
export async function ensureDefaultUser() {
  await connectToDatabase();

  const userCount = await User.countDocuments();
  if (userCount === 0) {
    const passwordHash = await hashPassword(DEFAULT_ADMIN_PASSWORD);
    await User.create({
      name: 'Timber Business Owner',
      username: DEFAULT_ADMIN_USERNAME,
      passwordHash,
      role: 'owner',
      isActive: true,
    });
    console.log(`[AUTH SEED] Initial business account created: username="${DEFAULT_ADMIN_USERNAME}"`);
  }
}
