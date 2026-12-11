import bcrypt from 'bcryptjs';
import { existsSync } from 'node:fs';
import { Prisma, UserRole } from '@prisma/client';
import process from 'node:process';
import { z } from 'zod';

if (existsSync('.env')) process.loadEnvFile('.env');

async function bootstrap() {
  const emailValue = process.env.SUPER_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SUPER_ADMIN_PASSWORD;
  const authSecret = process.env.AUTH_SECRET;
  const email = z.string().email().max(254).safeParse(emailValue);
  if (!email.success || !password || password.length < 16 || Buffer.byteLength(password, 'utf8') > 72) {
    throw new Error('Set SUPER_ADMIN_EMAIL to a valid email and SUPER_ADMIN_PASSWORD to 16-72 UTF-8 bytes in the server environment.');
  }
  if (!authSecret || authSecret.length < 32) {
    throw new Error('AUTH_SECRET must be configured with at least 32 characters before bootstrapping.');
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const { prisma } = await import('../lib/prisma');
  try {
  const result = await prisma.$transaction(async transaction => {
    const bootstrapCompleted = await transaction.platformConfiguration.findUnique({
      where: { key: 'dedicatedSuperAdminBootstrapped' },
      select: { key: true },
    });
    if (bootstrapCompleted) throw new Error('Dedicated Super Admin bootstrap has already been completed.');

    const configuredAccount = await transaction.user.findFirst({
      where: { email: { equals: email.data, mode: 'insensitive' } },
      select: { role: true, roleAssignments: { select: { role: true } } },
    });
    if (configuredAccount) {
      if (configuredAccount.role === 'SUPER_ADMIN' && configuredAccount.roleAssignments.some(item => item.role === 'SUPER_ADMIN')) {
        throw new Error('A Super Admin account already exists at the configured email; bootstrap is one-time.');
      }
      throw new Error('The configured owner email already belongs to an account; bootstrap never promotes existing accounts.');
    }

    const previousOwners = await transaction.user.findMany({
      where: {
        OR: [
          { role: 'SUPER_ADMIN' },
          { roleAssignments: { some: { role: 'SUPER_ADMIN' } } },
        ],
      },
      select: {
        id: true,
        role: true,
        roleAssignments: { select: { role: true } },
      },
    });
    const demotions = previousOwners.map(owner => ({
      id: owner.id,
      legacyRole: owner.role,
      assignedRoles: owner.roleAssignments.map(item => item.role),
      role: owner.roleAssignments.find(item => item.role !== 'SUPER_ADMIN')?.role
        ?? (owner.role !== 'SUPER_ADMIN' ? owner.role : undefined),
    }));
    if (demotions.some(owner => !owner.role)) {
      throw new Error('An existing Super Admin has no safe non-Super-Admin role to retain; resolve that account manually before separating ownership.');
    }

    const owner = await transaction.user.create({
      data: {
        name: 'Platform Owner',
        email: email.data,
        passwordHash,
        role: UserRole.SUPER_ADMIN,
        roleAssignments: { create: { role: UserRole.SUPER_ADMIN } },
      },
      select: { id: true },
    });
    await transaction.platformConfiguration.create({
      data: {
        key: 'dedicatedSuperAdminBootstrapped',
        value: { ownerId: owner.id },
        updatedById: owner.id,
      },
    });
    for (const previousOwner of demotions) {
      if (previousOwner.role && !previousOwner.assignedRoles.includes(previousOwner.role)) {
        await transaction.userRoleAssignment.create({
          data: { userId: previousOwner.id, role: previousOwner.role, assignedById: owner.id },
        });
      }
      await transaction.userRoleAssignment.deleteMany({
        where: { userId: previousOwner.id, role: UserRole.SUPER_ADMIN },
      });
      if (previousOwner.legacyRole === 'SUPER_ADMIN' && previousOwner.role) {
        await transaction.user.update({
          where: { id: previousOwner.id },
          data: { role: previousOwner.role },
        });
      }
      await transaction.auditLog.create({
        data: {
          actorId: owner.id,
          action: 'SUPER_ADMIN_ACCESS_SEPARATED',
          entityType: 'USER',
          entityId: previousOwner.id,
          metadata: { dedicatedOwnerId: owner.id },
        },
      });
    }
    await transaction.auditLog.create({
      data: {
        actorId: owner.id,
        action: 'DEDICATED_SUPER_ADMIN_BOOTSTRAPPED',
        entityType: 'USER',
        entityId: owner.id,
        metadata: { bootstrapMethod: 'environment_command' },
      },
    });
    return { id: owner.id, separatedAccounts: previousOwners.length };
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });

  console.info(`Created the separate Super Admin account (${email.data}, id ${result.id}); separated ${result.separatedAccounts} prior owner assignment(s). Remove SUPER_ADMIN_PASSWORD from the environment.`);
  } finally {
    await prisma.$disconnect();
  }
}

bootstrap()
  .catch(error => {
    console.error(error instanceof Error ? error.message : 'Super Admin bootstrap failed.');
    process.exitCode = 1;
  });
