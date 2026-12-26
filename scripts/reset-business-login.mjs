import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

async function resetBusinessLogin() {
  const uri = process.env.MONGODB_URI;
  const username = process.env.RESET_ADMIN_USERNAME?.trim().toLowerCase();
  const password = process.env.RESET_ADMIN_PASSWORD;
  if (!uri || !username || !password || password.length < 12 || password === 'timber_admin_2026') {
    throw new Error('Set MONGODB_URI, RESET_ADMIN_USERNAME and a new RESET_ADMIN_PASSWORD of at least 12 characters.');
  }
  await mongoose.connect(uri);
  try {
    const passwordHash = await bcrypt.hash(password, 12);
    const result = await mongoose.connection.collection('users').updateOne(
      { username }, { $set: { passwordHash, updatedAt: new Date() } }
    );
    if (!result.matchedCount) throw new Error('No account matched the supplied username.');
    console.info('Business login password updated.');
  } finally {
    await mongoose.disconnect();
  }
}

resetBusinessLogin().catch(() => {
  console.error('Password reset failed. Check the environment and account name.');
  process.exitCode = 1;
});
