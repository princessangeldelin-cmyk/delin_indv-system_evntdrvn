import bcrypt from "bcrypt";
import { sequelize } from "./models/db.js";
import { OrderItem, Product, PurchaseOrder, Supplier, User } from "./models/index.js";

const demoPassword = process.env.DEMO_PASSWORD;
if (!demoPassword || demoPassword.length < 8) {
  throw new Error("Set DEMO_PASSWORD to a value of at least 8 characters before seeding.");
}

const addDays = (daysAgo) => {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  return date;
};

try {
  await sequelize.authenticate();
  await sequelize.sync();

  const password = await bcrypt.hash(demoPassword, 12);
  const [admin] = await User.findOrCreate({
    where: { email: "admin.demo@supplylink.local" },
    defaults: { name: "Demo Administrator", password, role: "Administrator" }
  });
  const [staff] = await User.findOrCreate({
    where: { email: "staff.demo@supplylink.local" },
    defaults: { name: "Demo Staff", password, role: "Staff" }
  });

  const supplierRecords = [
    { name: "Northstar Foods", contactName: "Mia Santos", email: "mia@northstar.example", phone: "555-0101", address: "12 Market Road" },
    { name: "Brightway Packaging", contactName: "Leo Cruz", email: "leo@brightway.example", phone: "555-0102", address: "48 Industrial Avenue" },
    { name: "Harbor Cleaning Supply", contactName: "Ava Reyes", email: "ava@harborclean.example", phone: "555-0103", address: "7 Harbor Street" },
    { name: "Greenfield Produce", contactName: "Noah Lim", email: "noah@greenfield.example", phone: "555-0104", address: "25 Orchard Lane" },
    { name: "Golden Grain Millers", contactName: "Isla Tan", email: "isla@goldengrain.example", phone: "555-0105", address: "63 Mill Road" },
    { name: "Clearwater Beverages", contactName: "Ethan Dela Cruz", email: "ethan@clearwater.example", phone: "555-0106", address: "91 Riverside Drive" },
    { name: "Metro Office Goods", contactName: "Zoe Garcia", email: "zoe@metrooffice.example", phone: "555-0107", address: "14 Commerce Street" },
    { name: "Everclean Essentials", contactName: "Lucas Flores", email: "lucas@everclean.example", phone: "555-0108", address: "38 Warehouse Way" }
  ];
  const suppliers = {};
  for (const fields of supplierRecords) {
    const [supplier] = await Supplier.findOrCreate({ where: { name: fields.name }, defaults: fields });
    suppliers[fields.name] = supplier;
  }

  const productRecords = [
    { name: "Premium Rice", sku: "DEMO-RICE-001", unit: "kg", stockQuantity: 18, minimumStock: 25, unitPrice: 52.50, supplierId: suppliers["Northstar Foods"].id },
    { name: "Cooking Oil", sku: "DEMO-OIL-001", unit: "bottle", stockQuantity: 42, minimumStock: 15, unitPrice: 89.50, supplierId: suppliers["Northstar Foods"].id },
    { name: "Paper Cups", sku: "DEMO-CUP-001", unit: "pack", stockQuantity: 200, minimumStock: 50, unitPrice: 1.25, supplierId: suppliers["Brightway Packaging"].id },
    { name: "Nitrile Gloves", sku: "DEMO-GLOVE-001", unit: "box", stockQuantity: 8, minimumStock: 12, unitPrice: 125.00, supplierId: suppliers["Harbor Cleaning Supply"].id },
    { name: "White Sugar", sku: "DEMO-SUGAR-001", unit: "kg", stockQuantity: 60, minimumStock: 20, unitPrice: 44.00, supplierId: suppliers["Northstar Foods"].id },
    { name: "Brown Rice", sku: "DEMO-RICE-002", unit: "kg", stockQuantity: 35, minimumStock: 25, unitPrice: 49.00, supplierId: suppliers["Northstar Foods"].id },
    { name: "All-Purpose Flour", sku: "DEMO-FLOUR-001", unit: "kg", stockQuantity: 12, minimumStock: 20, unitPrice: 38.50, supplierId: suppliers["Golden Grain Millers"].id },
    { name: "Canned Tomatoes", sku: "DEMO-TOMATO-001", unit: "can", stockQuantity: 84, minimumStock: 30, unitPrice: 32.00, supplierId: suppliers["Northstar Foods"].id },
    { name: "Fresh Bananas", sku: "DEMO-BANANA-001", unit: "kg", stockQuantity: 18, minimumStock: 25, unitPrice: 68.00, supplierId: suppliers["Greenfield Produce"].id },
    { name: "Fresh Onions", sku: "DEMO-ONION-001", unit: "kg", stockQuantity: 42, minimumStock: 20, unitPrice: 75.00, supplierId: suppliers["Greenfield Produce"].id },
    { name: "Bottled Water", sku: "DEMO-WATER-001", unit: "case", stockQuantity: 16, minimumStock: 18, unitPrice: 120.00, supplierId: suppliers["Clearwater Beverages"].id },
    { name: "Orange Juice", sku: "DEMO-JUICE-001", unit: "bottle", stockQuantity: 48, minimumStock: 20, unitPrice: 55.00, supplierId: suppliers["Clearwater Beverages"].id },
    { name: "Takeout Containers", sku: "DEMO-TAKEOUT-001", unit: "pack", stockQuantity: 24, minimumStock: 30, unitPrice: 95.00, supplierId: suppliers["Brightway Packaging"].id },
    { name: "Paper Napkins", sku: "DEMO-NAPKIN-001", unit: "pack", stockQuantity: 110, minimumStock: 40, unitPrice: 28.00, supplierId: suppliers["Brightway Packaging"].id },
    { name: "Dish Soap", sku: "DEMO-SOAP-001", unit: "bottle", stockQuantity: 14, minimumStock: 18, unitPrice: 72.00, supplierId: suppliers["Everclean Essentials"].id },
    { name: "Sanitizing Spray", sku: "DEMO-SANITIZER-001", unit: "bottle", stockQuantity: 32, minimumStock: 15, unitPrice: 110.00, supplierId: suppliers["Everclean Essentials"].id },
    { name: "Copy Paper", sku: "DEMO-PAPER-001", unit: "ream", stockQuantity: 55, minimumStock: 25, unitPrice: 245.00, supplierId: suppliers["Metro Office Goods"].id },
    { name: "Thermal Receipt Rolls", sku: "DEMO-ROLL-001", unit: "box", stockQuantity: 9, minimumStock: 12, unitPrice: 360.00, supplierId: suppliers["Metro Office Goods"].id },
    { name: "Black Tea", sku: "DEMO-TEA-001", unit: "box", stockQuantity: 27, minimumStock: 15, unitPrice: 135.00, supplierId: suppliers["Clearwater Beverages"].id },
    { name: "Vegetable Oil", sku: "DEMO-OIL-002", unit: "bottle", stockQuantity: 22, minimumStock: 18, unitPrice: 92.00, supplierId: suppliers["Northstar Foods"].id }
  ];
  const products = {};
  for (const fields of productRecords) {
    const [product] = await Product.findOrCreate({ where: { sku: fields.sku }, defaults: fields });
    products[fields.sku] = product;
  }

  const orderRecords = [
    {
      orderNumber: "DEMO-PO-001",
      supplierName: "Northstar Foods",
      creator: staff,
      status: "Pending approval",
      daysAgo: 1,
      lines: [{ sku: "DEMO-RICE-001", quantity: 20, receivedQuantity: 0 }]
    },
    {
      orderNumber: "DEMO-PO-002",
      supplierName: "Northstar Foods",
      creator: staff,
      status: "Approved",
      daysAgo: 3,
      lines: [{ sku: "DEMO-OIL-001", quantity: 12, receivedQuantity: 0 }]
    },
    {
      orderNumber: "DEMO-PO-003",
      supplierName: "Harbor Cleaning Supply",
      creator: staff,
      status: "Partially received",
      daysAgo: 7,
      lines: [{ sku: "DEMO-GLOVE-001", quantity: 10, receivedQuantity: 4 }]
    },
    {
      orderNumber: "DEMO-PO-004",
      supplierName: "Brightway Packaging",
      creator: admin,
      status: "Received",
      daysAgo: 12,
      lines: [{ sku: "DEMO-CUP-001", quantity: 100, receivedQuantity: 100 }]
    },
    {
      orderNumber: "DEMO-PO-005",
      supplierName: "Greenfield Produce",
      creator: staff,
      status: "Pending approval",
      daysAgo: 0,
      lines: [
        { sku: "DEMO-BANANA-001", quantity: 15, receivedQuantity: 0 },
        { sku: "DEMO-ONION-001", quantity: 10, receivedQuantity: 0 }
      ]
    },
    {
      orderNumber: "DEMO-PO-006",
      supplierName: "Golden Grain Millers",
      creator: admin,
      status: "Approved",
      daysAgo: 2,
      lines: [{ sku: "DEMO-FLOUR-001", quantity: 25, receivedQuantity: 0 }]
    },
    {
      orderNumber: "DEMO-PO-007",
      supplierName: "Clearwater Beverages",
      creator: staff,
      status: "Partially received",
      daysAgo: 4,
      lines: [
        { sku: "DEMO-WATER-001", quantity: 20, receivedQuantity: 8 },
        { sku: "DEMO-JUICE-001", quantity: 24, receivedQuantity: 12 }
      ]
    },
    {
      orderNumber: "DEMO-PO-008",
      supplierName: "Metro Office Goods",
      creator: admin,
      status: "Received",
      daysAgo: 6,
      lines: [
        { sku: "DEMO-PAPER-001", quantity: 10, receivedQuantity: 10 },
        { sku: "DEMO-ROLL-001", quantity: 5, receivedQuantity: 5 }
      ]
    },
    {
      orderNumber: "DEMO-PO-009",
      supplierName: "Everclean Essentials",
      creator: staff,
      status: "Approved",
      daysAgo: 8,
      lines: [
        { sku: "DEMO-SOAP-001", quantity: 20, receivedQuantity: 0 },
        { sku: "DEMO-SANITIZER-001", quantity: 12, receivedQuantity: 0 }
      ]
    },
    {
      orderNumber: "DEMO-PO-010",
      supplierName: "Northstar Foods",
      creator: staff,
      status: "Received",
      daysAgo: 10,
      lines: [
        { sku: "DEMO-RICE-002", quantity: 30, receivedQuantity: 30 },
        { sku: "DEMO-TOMATO-001", quantity: 24, receivedQuantity: 24 }
      ]
    },
    {
      orderNumber: "DEMO-PO-011",
      supplierName: "Brightway Packaging",
      creator: admin,
      status: "Pending approval",
      daysAgo: 13,
      lines: [
        { sku: "DEMO-TAKEOUT-001", quantity: 18, receivedQuantity: 0 },
        { sku: "DEMO-NAPKIN-001", quantity: 40, receivedQuantity: 0 }
      ]
    },
    {
      orderNumber: "DEMO-PO-012",
      supplierName: "Clearwater Beverages",
      creator: staff,
      status: "Received",
      daysAgo: 16,
      lines: [{ sku: "DEMO-TEA-001", quantity: 15, receivedQuantity: 15 }]
    },
    {
      orderNumber: "DEMO-PO-013",
      supplierName: "Greenfield Produce",
      creator: admin,
      status: "Partially received",
      daysAgo: 19,
      lines: [
        { sku: "DEMO-BANANA-001", quantity: 20, receivedQuantity: 8 },
        { sku: "DEMO-ONION-001", quantity: 18, receivedQuantity: 18 }
      ]
    },
    {
      orderNumber: "DEMO-PO-014",
      supplierName: "Golden Grain Millers",
      creator: staff,
      status: "Approved",
      daysAgo: 23,
      lines: [
        { sku: "DEMO-FLOUR-001", quantity: 16, receivedQuantity: 0 },
        { sku: "DEMO-RICE-001", quantity: 25, receivedQuantity: 0 }
      ]
    },
    {
      orderNumber: "DEMO-PO-015",
      supplierName: "Metro Office Goods",
      creator: admin,
      status: "Received",
      daysAgo: 27,
      lines: [
        { sku: "DEMO-PAPER-001", quantity: 8, receivedQuantity: 8 },
        { sku: "DEMO-ROLL-001", quantity: 4, receivedQuantity: 4 }
      ]
    },
    {
      orderNumber: "DEMO-PO-016",
      supplierName: "Harbor Cleaning Supply",
      creator: staff,
      status: "Pending approval",
      daysAgo: 30,
      lines: [{ sku: "DEMO-GLOVE-001", quantity: 12, receivedQuantity: 0 }]
    },
    {
      orderNumber: "DEMO-PO-017",
      supplierName: "Northstar Foods",
      creator: admin,
      status: "Approved",
      daysAgo: 35,
      lines: [{ sku: "DEMO-OIL-002", quantity: 18, receivedQuantity: 0 }]
    }
  ];

  for (const record of orderRecords) {
    const [order, created] = await PurchaseOrder.findOrCreate({
      where: { orderNumber: record.orderNumber },
      defaults: {
        supplierId: suppliers[record.supplierName].id,
        createdById: record.creator.id,
        status: record.status,
        totalAmount: record.lines.reduce((sum, line) => sum + line.quantity * Number(products[line.sku].unitPrice), 0).toFixed(2),
        createdAt: addDays(record.daysAgo),
        updatedAt: addDays(record.daysAgo)
      }
    });
    if (created) {
      await OrderItem.bulkCreate(record.lines.map(line => ({
        purchaseOrderId: order.id,
        productId: products[line.sku].id,
        quantity: line.quantity,
        receivedQuantity: line.receivedQuantity,
        unitPrice: products[line.sku].unitPrice
      })));
    }
  }

  console.log("Demo data is ready: 2 users, 8 suppliers, 20 products, and up to 17 purchase orders.");
  console.log("Demo accounts: admin.demo@supplylink.local and staff.demo@supplylink.local");
  console.log("Their password is the DEMO_PASSWORD value used when running the seed command.");
} catch (error) {
  console.error("SupplyLink demo seeding failed:", error);
  process.exitCode = 1;
} finally {
  await sequelize.close();
}
