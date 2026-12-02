import mongoose from 'mongoose';
import { z } from 'zod';
import { ConfigurationError, type Environment } from '../config/env.js';
import { Counter, User, ensureIndexes, type Role } from '../domain/models.js';
import { newPassword } from '../security/auth.js';
import { hashPassword } from '../security/crypto.js';

export const stagingRoleEmails = {
  editor: 'editor@hrpf-staging.invalid',
  case_manager: 'case-manager@hrpf-staging.invalid',
} as const;

export function stagingAccountInput(env: Environment, source: NodeJS.ProcessEnv) {
  if (env.NODE_ENV !== 'production' || env.MONGODB_DB_NAME !== 'hrpf_staging' ||
      env.CLOUDINARY_NAMESPACE !== 'hrpf/staging' || !env.MONGODB_URI) {
    throw new ConfigurationError('Test account setup requires the hosted hrpf_staging database and hrpf/staging namespace.');
  }
  const email = z.email().max(254).safeParse(source.SEED_ADMIN_EMAIL?.trim().toLowerCase());
  const password = newPassword.safeParse(source.SEED_ADMIN_PASSWORD);
  if (!email.success || !password.success) {
    throw new ConfigurationError('Set SEED_ADMIN_EMAIL and a private SEED_ADMIN_PASSWORD (12–200 characters) for staging account setup.');
  }
  if (Object.values(stagingRoleEmails).some(value => value === email.data)) {
    throw new ConfigurationError('SEED_ADMIN_EMAIL must differ from the reserved staging role accounts.');
  }
  return { email: email.data, password: password.data };
}

export async function createStagingAccounts(env: Environment, source: NodeJS.ProcessEnv) {
  const input = stagingAccountInput(env, source);
  if (mongoose.connection.name !== 'hrpf_staging' || mongoose.connection.readyState !== 1) {
    throw new ConfigurationError('Test account setup requires a connected hrpf_staging database.');
  }
  // Separate salts, computed sequentially to bound scrypt memory on the free service.
  const accounts: { email: string; name: string; role: Role; passwordHash: string }[] = [];
  for (const account of [
    { email: input.email, name: 'HRPF staging administrator', role: 'super_admin' },
    { email: stagingRoleEmails.editor, name: 'Staging test editor', role: 'editor' },
    { email: stagingRoleEmails.case_manager, name: 'Staging test case manager', role: 'case_manager' },
  ] as const) {
    accounts.push({ ...account, passwordHash: await hashPassword(input.password) });
  }
  return mongoose.connection.transaction(async session => {
    // Share the existing account-governance lock with other account creation paths.
    await Counter.findOneAndUpdate({ key: 'security:user-governance' }, { $inc: { sequence: 1 } }, { session, upsert: true });
    if (await User.exists({}).session(session)) return 'preserved' as const;
    await User.create(accounts, { session, ordered: true });
    return 'created' as const;
  });
}

export async function prepareStagingAccounts(env: Environment, source: NodeJS.ProcessEnv) {
  // Reject a live target or incomplete credentials before opening a connection.
  stagingAccountInput(env, source);
  await mongoose.connect(env.MONGODB_URI!, {
    dbName: 'hrpf_staging', autoIndex: false, serverSelectionTimeoutMS: 5000,
  });
  try {
    await ensureIndexes();
    return await createStagingAccounts(env, source);
  } finally { await mongoose.disconnect(); }
}
