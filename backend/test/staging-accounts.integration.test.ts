import { after, before, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import { parseEnv, type Environment } from '../src/config/env.js';
import { User, Counter, ensureIndexes } from '../src/domain/models.js';
import { createStagingAccounts, prepareStagingAccounts, stagingRoleEmails } from '../src/infrastructure/staging-accounts.js';
import { hashPassword, verifyPassword } from '../src/security/crypto.js';

describe('one-time hosted staging account setup', { timeout: 120000 }, () => {
  let mongo: MongoMemoryReplSet, env: Environment;
  const source = { SEED_ADMIN_EMAIL: 'admin@example.org', SEED_ADMIN_PASSWORD: 'synthetic-staging-password' };
  before(async () => {
    mongo = await MongoMemoryReplSet.create({
      binary: { version: process.env.MONGOMS_VERSION || '8.0.5' }, replSet: { count: 1 },
      instanceOpts: [{ args: ['--nounixsocket', '--setParameter', 'diagnosticDataCollectionEnabled=false'] }],
    });
    env = parseEnv({ NODE_ENV: 'production', FRONTEND_URL: 'https://preview.example.org',
      MONGODB_URI: mongo.getUri(), MONGODB_DB_NAME: 'hrpf_staging', CLOUDINARY_NAMESPACE: 'hrpf/staging' });
  });
  beforeEach(async () => {
    await mongoose.connect(env.MONGODB_URI!, { dbName: 'hrpf_staging', autoIndex: false });
    await ensureIndexes();
    await User.deleteMany({}); await Counter.deleteMany({});
  });
  after(async () => { await mongoose.disconnect(); if (mongo) await mongo.stop(); });
  it('creates the three intended roles with separate salts and preserves edited accounts on a repeat setup', async () => {
    await mongoose.disconnect();
    assert.equal(await prepareStagingAccounts(env, source), 'created');
    assert.equal(mongoose.connection.readyState, 0);
    await mongoose.connect(env.MONGODB_URI!, { dbName: 'hrpf_staging', autoIndex: false });
    const users = await User.find().select('+passwordHash').sort({ email: 1 }).lean();
    assert.deepEqual(users.map(user => user.role).sort(), ['case_manager', 'editor', 'super_admin']);
    assert.equal(new Set(users.map(user => user.passwordHash)).size, 3);
    for (const user of users) assert.ok(await verifyPassword(source.SEED_ADMIN_PASSWORD, user.passwordHash));
    assert.equal(users.find(user => user.role === 'editor')!.email, stagingRoleEmails.editor);
    await User.updateOne({ email: source.SEED_ADMIN_EMAIL }, { $set: { name: 'Existing edited name', active: false, authVersion: 2 } });
    const snapshot = JSON.stringify(await User.find().select('+passwordHash').sort({ email: 1 }).lean());
    assert.equal(await createStagingAccounts(env, { ...source, SEED_ADMIN_EMAIL: 'other@example.org', SEED_ADMIN_PASSWORD: 'replacement-not-applied' }), 'preserved');
    assert.equal(JSON.stringify(await User.find().select('+passwordHash').sort({ email: 1 }).lean()), snapshot);
  });
  it('serializes competing setup attempts and does not add privileged accounts to an existing database', async () => {
    assert.deepEqual((await Promise.all([createStagingAccounts(env, source), createStagingAccounts(env, source)])).sort(), ['created', 'preserved']);
    assert.equal(await User.countDocuments(), 3);
    await User.deleteMany({});
    const existing = await User.create({ email: 'existing@example.org', name: 'Existing editor', role: 'editor', passwordHash: await hashPassword('existing-test-password') });
    assert.equal(await createStagingAccounts(env, source), 'preserved');
    assert.equal(await User.countDocuments(), 1);
    assert.equal((await User.findById(existing.id))!.role, 'editor');
  });
  it('refuses a connection whose database does not match the guarded staging configuration', async () => {
    await mongoose.disconnect();
    await mongoose.connect(env.MONGODB_URI!, { dbName: 'other_disposable_database', autoIndex: false });
    await assert.rejects(createStagingAccounts(env, source), /connected hrpf_staging/);
    assert.equal(await User.countDocuments(), 0);
  });
});
