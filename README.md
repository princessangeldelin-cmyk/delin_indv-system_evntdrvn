# SupplyLink

SupplyLink is a small XianFire (Express) application for managing supplier records and reviewing supplier reports. It uses Xian `.xian` views, Sequelize, and MySQL.

## Requirements

- Node.js 18 or newer
- MySQL 8 or compatible MySQL server

## Start the application

1. Install the project dependencies:

   ```powershell
   npm install
   ```

2. Set the MySQL connection settings in the current PowerShell session if they differ from the defaults (`localhost:3306`, user `root`, blank password):

   ```powershell
   $env:DB_HOST = "localhost"
   $env:DB_PORT = "3306"
   $env:DB_USER = "root"
   $env:DB_PASSWORD = "your-mysql-password"
   $env:DB_NAME = "supplylink_delin"
   $env:SESSION_SECRET = "replace-this-with-a-long-random-secret"
   ```

3. Create the database and the five application tables:

   ```powershell
   npm run migrate
   ```

   The migration uses Sequelize `sync()` without `force`; it does not drop existing tables.

4. Start the server:

   ```powershell
   npm start
   ```

5. Open `http://localhost:3000`. On the first visit, register the initial Administrator account. After setup, registration is disabled. The Administrator can create Staff accounts from **User accounts**.

## Explore with demo data

After running the migration, seed sample supplier, user, product, and purchase-order records:

```powershell
$env:DEMO_PASSWORD = "choose-a-demo-password"
npm run seed
```

The demo password must be at least 8 characters. The seed can be run again without duplicating its demo records; it does not change existing records or accounts. Sign in with `admin.demo@supplylink.local` or `staff.demo@supplylink.local` and the `DEMO_PASSWORD` value used when their accounts were first created. These are local demonstration accounts, not production credentials.

The sample data includes 8 suppliers, 20 products, and up to 17 purchase records in several workflow states. Supplier reports use the historical purchasing records to summarize activity and spending; product and purchase-order management screens are not part of the application workflow.

## Workflow

- Add and maintain suppliers, including their contact details and address.
- Use **Reports** to review purchasing activity and supplier spending by date range. Download the report as CSV, Word, or PDF.
- Supplier and report tables are paginated for easier browsing.

The database contains `users`, `suppliers`, `products`, `purchase_orders`, and `order_items`; product and purchase-order records remain available as historical data for supplier reports. Sales, payments, external inventory integrations, and discrepancy history are outside this simple implementation.

## Roles

- **Administrator**: supplier management, user account management, and supplier reports.
- **Staff**: supplier creation and updates, and supplier reports. Staff cannot delete suppliers.
