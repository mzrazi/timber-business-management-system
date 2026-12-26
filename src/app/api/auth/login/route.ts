import { publicErrorMessage } from '@/lib/apiErrors';
import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/db/connection';
import User from '@/models/User';
import { verifyPassword } from '@/lib/auth/password';
import { createSessionToken, setSessionCookie } from '@/lib/auth/session';
import { LoginSchema } from '@/validators/auth.schema';
import { ensureDefaultUser } from '@/lib/auth/seed';
import { allowLoginAttempt } from '@/lib/auth/loginThrottle';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parseResult = LoginSchema.safeParse(body);

    if (!parseResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: 'Validation failed',
          details: parseResult.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const { username, password } = parseResult.data;

    await connectToDatabase();
    if (!await allowLoginAttempt(username)) {
      return NextResponse.json({ success: false, error: 'Too many login attempts. Try again later.' },
        { status: 429, headers: { 'Retry-After': '900' } });
    }
    await ensureDefaultUser();
    const user = await User.findOne({ username: username.toLowerCase() });

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Invalid username or password' },
        { status: 401 }
      );
    }

    if (!user.isActive) {
      return NextResponse.json(
        { success: false, error: 'This business account has been deactivated' },
        { status: 403 }
      );
    }

    const isMatch = await verifyPassword(password, user.passwordHash);
    // Accounts created by older versions may still use the published starter password.
    if (!isMatch || password === 'timber_admin_2026') {
      return NextResponse.json(
        { success: false, error: 'Invalid username or password' },
        { status: 401 }
      );
    }

    // Update last login timestamp
    user.lastLoginAt = new Date();
    await user.save();

    const token = await createSessionToken({
      userId: user._id.toString(),
      username: user.username,
      name: user.name,
      role: user.role,
    });

    await setSessionCookie(token);

    return NextResponse.json({
      success: true,
      message: 'Login successful',
      user: {
        id: user._id.toString(),
        name: user.name,
        username: user.username,
        role: user.role,
      },
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: publicErrorMessage(error, 'Internal server error') },
      { status: 500 }
    );
  }
}
