# StockPilot role access changes

## Roles and permissions

| Feature | Admin | Employee |
|---|---:|---:|
| Dashboard and inventory viewing | Yes | Yes |
| Product create/edit/delete | Yes | No |
| Category create/edit/delete | Yes | No |
| Stock increase/reduction | Yes | Yes |
| Stock transaction history | Yes | Yes |
| CSV inventory export | Yes | Yes |
| Create/list employee accounts | Yes | No |
| Seed demo inventory | Yes | No |

## Applying these changes

1. Extract this update bundle into your project root, keeping the folder structure. Allow it to replace the matching files.
2. Restart the Next.js development server. No new npm package is required.
3. Sign in with your existing Admin account. If the database has never created an Admin account, the existing bootstrap code still creates `admin@example.com` with the demo password `password123`; change that password before using the app with real data.
4. Open **Employee Management** in the sidebar and create employee accounts.
5. Existing database users whose role is still `user` are handled as Employees by the updated safe-user/auth mapping and are included in the employee list. Their database role value is not destructively rewritten.

## Important implementation notes

- The public registration endpoint ignores any submitted role and always creates an Employee.
- Employee permissions are checked in API route handlers, not only by hiding buttons in the UI.
- Employees can change stock only through the inventory adjustment endpoint. They cannot use product update requests to change product master data or quantity.
- Employee Management currently supports creating and listing employee accounts. Account suspension/deactivation and password reset are not included in this change.
- The project uses both custom JWT authentication and NextAuth; this update preserves the existing authentication approach.
