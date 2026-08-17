import 'dotenv/config';

import { PrismaPg } from '@prisma/adapter-pg';

import { PrismaClient } from '@prisma/client';

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});

const prisma = new PrismaClient({
  adapter,
});

const permissions = [
  // Dashboard
  ['dashboard:read', 'View admin dashboard'],

  // Products
  ['product:create', 'Create products'],
  ['product:read', 'View products'],
  ['product:update', 'Update products'],
  ['product:delete', 'Delete products'],

  // Categories
  ['category:create', 'Create categories'],
  ['category:read', 'View categories'],
  ['category:update', 'Update categories'],
  ['category:delete', 'Delete categories'],

  // Orders
  ['order:read', 'View orders'],
  ['order:update', 'Update order status'],
  ['order:cancel', 'Cancel orders'],

  // Inventory
  ['inventory:read', 'View inventory'],
  ['inventory:update', 'Update inventory'],

  // Users
  ['user:read', 'View users'],
  ['user:update', 'Update users'],

  // Payments
  ['payments:read', 'View payments'],
  ['payments:refund', 'Process payment refunds'],
];

const roles = [
  {
    name: 'SUPER_ADMIN',
    description: 'Full system access',
  },
  {
    name: 'PRODUCT_MANAGER',
    description: 'Manage products and categories',
  },
  {
    name: 'ORDER_MANAGER',
    description: 'Manage customer orders',
  },
  {
    name: 'INVENTORY_MANAGER',
    description: 'Manage inventory',
  },
  {
    name: 'CUSTOMER_SUPPORT',
    description: 'Manage customer related operations',
  },
  {
    name: 'CUSTOMER',
    description: 'Customer who can purchase products',
  },
];

async function main() {
  console.log('Seeding RBAC...');

  // 1. Permissions
  for (const [name, description] of permissions) {
    await prisma.permission.upsert({
      where: { name },
      update: {
        description,
      },
      create: {
        name,
        description,
      },
    });
  }

  // 2. Roles
  for (const role of roles) {
    await prisma.role.upsert({
      where: {
        name: role.name,
      },
      update: {
        description: role.description,
      },
      create: role,
    });
  }

  // 3. Get all permissions
  const allPermissions = await prisma.permission.findMany();

  // 4. SUPER_ADMIN gets everything
  const superAdmin = await prisma.role.findUnique({
    where: {
      name: 'SUPER_ADMIN',
    },
  });

  if (superAdmin) {
    for (const permission of allPermissions) {
      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: {
            roleId: superAdmin.id,
            permissionId: permission.id,
          },
        },
        update: {},
        create: {
          roleId: superAdmin.id,
          permissionId: permission.id,
        },
      });
    }
  }

  // 5. Product Manager
  await assignPermissions('PRODUCT_MANAGER', [
    'product:create',
    'product:read',
    'product:update',
    'product:delete',
    'category:create',
    'category:read',
    'category:update',
    'category:delete',
  ]);

  // 6. Order Manager
  await assignPermissions('ORDER_MANAGER', [
    'order:read',
    'order:update',
    'order:cancel',
  ]);

  // 7. Inventory Manager
  await assignPermissions('INVENTORY_MANAGER', [
    'inventory:read',
    'inventory:update',
  ]);

  // 8. Customer Support
  await assignPermissions('CUSTOMER_SUPPORT', [
    'dashboard:read',
    'order:read',
    'user:read',
    'user:update',
    'payments:read',
  ]);

  // 9. Customer
  await assignPermissions('CUSTOMER', ['product:read', 'category:read']);
}

async function assignPermissions(roleName: string, permissionNames: string[]) {
  const role = await prisma.role.findUnique({
    where: {
      name: roleName,
    },
  });

  if (!role) {
    throw new Error(`Role not found: ${roleName}`);
  }

  for (const permissionName of permissionNames) {
    const permission = await prisma.permission.findUnique({
      where: {
        name: permissionName,
      },
    });

    if (!permission) {
      throw new Error(`Permission not found: ${permissionName}`);
    }

    await prisma.rolePermission.upsert({
      where: {
        roleId_permissionId: {
          roleId: role.id,
          permissionId: permission.id,
        },
      },
      update: {},
      create: {
        roleId: role.id,
        permissionId: permission.id,
      },
    });
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
