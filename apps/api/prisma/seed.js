"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const adapter_pg_1 = require("@prisma/adapter-pg");
const client_1 = require("@prisma/client");
const adapter = new adapter_pg_1.PrismaPg({
    connectionString: process.env.DATABASE_URL,
});
const prisma = new client_1.PrismaClient({
    adapter,
});
const permissions = [
    ['dashboard:read', 'View admin dashboard'],
    ['product:create', 'Create products'],
    ['product:read', 'View products'],
    ['product:update', 'Update products'],
    ['product:delete', 'Delete products'],
    ['category:create', 'Create categories'],
    ['category:read', 'View categories'],
    ['category:update', 'Update categories'],
    ['category:delete', 'Delete categories'],
    ['order:read', 'View orders'],
    ['order:update', 'Update order status'],
    ['order:cancel', 'Cancel orders'],
    ['inventory:read', 'View inventory'],
    ['inventory:update', 'Update inventory'],
    ['user:read', 'View users'],
    ['user:update', 'Update users'],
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
    const allPermissions = await prisma.permission.findMany();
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
    await assignPermissions('ORDER_MANAGER', [
        'order:read',
        'order:update',
        'order:cancel',
    ]);
    await assignPermissions('INVENTORY_MANAGER', [
        'inventory:read',
        'inventory:update',
    ]);
    await assignPermissions('CUSTOMER_SUPPORT', [
        'dashboard:read',
        'order:read',
        'user:read',
        'user:update',
        'payments:read',
    ]);
    await assignPermissions('CUSTOMER', ['product:read', 'category:read']);
}
async function assignPermissions(roleName, permissionNames) {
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
//# sourceMappingURL=seed.js.map