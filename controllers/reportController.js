import { Op, col, fn, literal } from "sequelize";
import { Document, HeadingLevel, Packer, Paragraph } from "docx";
import PDFDocument from "pdfkit";
import { PurchaseOrder, Supplier } from "../models/index.js";

const PAGE_SIZE = 10;

const validDate = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

const getDateRange = (query) => {
  const today = new Date().toISOString().slice(0, 10);
  const defaultFrom = new Date(Date.now() - 29 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const from = query.from || defaultFrom;
  const to = query.to || today;

  if (!validDate(from) || !validDate(to) || from > to) {
    return { error: "Choose valid dates and make sure the start date is not after the end date." };
  }

  return {
    from,
    to,
    start: new Date(`${from}T00:00:00.000Z`),
    end: new Date(`${to}T23:59:59.999Z`)
  };
};

const getOrdersForRange = (range, options = {}) => PurchaseOrder.findAll({
  where: { createdAt: { [Op.between]: [range.start, range.end] } },
  include: [{ model: Supplier, attributes: ["id", "name"] }],
  order: [["createdAt", "DESC"]],
  ...options
});

const getPagination = (requestedPage, totalCount, from, to) => {
  const parsedPage = Number(requestedPage);
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const page = Number.isInteger(parsedPage) && parsedPage > 0
    ? Math.min(parsedPage, totalPages)
    : 1;
  const pageUrl = (pageNumber) =>
    `/reports?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}&page=${pageNumber}`;
  const start = Math.max(1, Math.min(page - 2, totalPages - 4));
  const end = Math.min(totalPages, start + 4);
  return {
    page,
    totalPages,
    totalCount,
    hasPrevious: page > 1,
    hasNext: page < totalPages,
    previousUrl: pageUrl(page - 1),
    nextUrl: pageUrl(page + 1),
    pages: Array.from({ length: end - start + 1 }, (_, index) => {
      const number = start + index;
      return { number, current: number === page, url: pageUrl(number) };
    })
  };
};

const getReportSummary = async (range) => {
  const where = { createdAt: { [Op.between]: [range.start, range.end] } };
  const [orderCount, spend, pendingCount, receivedCount, supplierRows] = await Promise.all([
    PurchaseOrder.count({ where }),
    PurchaseOrder.sum("totalAmount", { where }),
    PurchaseOrder.count({ where: { ...where, status: "Pending approval" } }),
    PurchaseOrder.count({ where: { ...where, status: "Received" } }),
    PurchaseOrder.findAll({
      attributes: [
        "supplierId",
        [fn("COUNT", col("PurchaseOrder.id")), "orderCount"],
        [fn("SUM", col("PurchaseOrder.totalAmount")), "spend"]
      ],
      where,
      include: [{ model: Supplier, attributes: ["id", "name"] }],
      group: ["PurchaseOrder.supplierId", "Supplier.id", "Supplier.name"],
      order: [[literal("spend"), "DESC"]]
    })
  ]);
  const suppliers = supplierRows.map(row => ({
    name: row.Supplier.name,
    orderCount: Number(row.get("orderCount")),
    spend: Number(row.get("spend"))
  }));
  const largestSpend = suppliers[0]?.spend || 1;
  for (const supplier of suppliers) {
    supplier.sharePercent = Math.max(3, Math.round(supplier.spend / largestSpend * 100));
    supplier.spendFormatted = supplier.spend.toFixed(2);
  }
  return {
    summary: {
      orderCount,
      spend: Number(spend || 0),
      spendFormatted: Number(spend || 0).toFixed(2),
      pendingCount,
      receivedCount
    },
    suppliers
  };
};

const getReportData = async (query) => {
  const range = getDateRange(query);
  if (range.error) return range;
  return { range, ...await getReportSummary(range) };
};

const getReportOrRedirect = async (req, res) => {
  const report = await getReportData(req.query);
  if (report.error) {
    req.flash("error_msg", report.error);
    res.redirect("/reports");
    return null;
  }
  return report;
};

export const reportsPage = async (req, res, next) => {
  try {
    const report = await getReportData(req.query);
    if (report.error) {
      req.flash("error_msg", report.error);
      return res.redirect("/reports");
    }

    const pagination = getPagination(
      req.query.page,
      report.summary.orderCount,
      report.range.from,
      report.range.to
    );
    const orders = await getOrdersForRange(report.range, {
      limit: PAGE_SIZE,
      offset: (pagination.page - 1) * PAGE_SIZE
    });
    const reportOrders = orders.map(order => ({
      ...order.get({ plain: true }),
      displayTotal: Number(order.totalAmount).toFixed(2)
    }));
    res.render("reports", {
      title: "Supplier reports",
      activePage: "reports",
      from: report.range.from,
      to: report.range.to,
      summary: report.summary,
      suppliers: report.suppliers,
      orders: reportOrders,
      pagination
    });
  } catch (error) {
    next(error);
  }
};

const csvCell = (value) => {
  let text = String(value ?? "");
  if (/^[\s]*[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
};

export const exportSupplierReportCsv = async (req, res, next) => {
  try {
    const report = await getReportOrRedirect(req, res);
    if (!report) return;
    const orders = await getOrdersForRange(report.range);
    const rows = [
      ["Reference", "Date", "Supplier", "Status", "Total"],
      ...orders.map(order => [
        order.orderNumber,
        order.createdAt.toISOString(),
        order.Supplier.name,
        order.status,
        `₱${Number(order.totalAmount).toFixed(2)}`
      ])
    ];
    const csv = rows.map(row => row.map(csvCell).join(",")).join("\r\n");
    res.set({
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="supplylink-suppliers-${report.range.from}-to-${report.range.to}.csv"`
    });
    res.send(`\uFEFF${csv}`);
  } catch (error) {
    next(error);
  }
};

export const exportSupplierReportWord = async (req, res, next) => {
  try {
    const report = await getReportOrRedirect(req, res);
    if (!report) return;
    const orders = await getOrdersForRange(report.range);
    const children = [
      new Paragraph({ text: "SupplyLink Supplier Report", heading: HeadingLevel.TITLE }),
      new Paragraph({ text: `Report period: ${report.range.from} to ${report.range.to}` }),
      new Paragraph({ text: "Summary", heading: HeadingLevel.HEADING_1 }),
      new Paragraph({ text: `Supplier transactions: ${report.summary.orderCount}` }),
      new Paragraph({ text: `Purchasing total: ₱${report.summary.spend.toFixed(2)}` }),
      new Paragraph({ text: `Pending approval: ${report.summary.pendingCount}` }),
      new Paragraph({ text: `Received orders: ${report.summary.receivedCount}` }),
      new Paragraph({ text: "Spend by supplier", heading: HeadingLevel.HEADING_1 })
    ];
    children.push(...(report.suppliers.length
      ? report.suppliers.map(supplier => new Paragraph({
        text: `${supplier.name} - ${supplier.orderCount} records - ₱${supplier.spend.toFixed(2)}`
      }))
      : [new Paragraph({ text: "No purchasing activity in this period." })]));
    children.push(    new Paragraph({ text: "Supplier activity", heading: HeadingLevel.HEADING_1 }));
    children.push(...(orders.length
      ? orders.map(order => new Paragraph({
        text: `${order.orderNumber} | ${order.createdAt.toISOString().slice(0, 10)} | ${order.Supplier.name} | ${order.status} | ₱${Number(order.totalAmount).toFixed(2)}`
      }))
      : [new Paragraph({ text: "No supplier activity in this period." })]));

    const document = new Document({ sections: [{ children }] });
    const buffer = await Packer.toBuffer(document);
    res.set({
      "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "Content-Disposition": `attachment; filename="supplylink-suppliers-${report.range.from}-to-${report.range.to}.docx"`
    });
    res.send(buffer);
  } catch (error) {
    next(error);
  }
};

const createPdfReport = async (report) => {
  const orders = await getOrdersForRange(report.range);
  return new Promise((resolve, reject) => {
  const document = new PDFDocument({ size: "A4", margin: 48 });
  const chunks = [];
  document.on("data", chunk => chunks.push(chunk));
  document.on("end", () => resolve(Buffer.concat(chunks)));
  document.on("error", reject);

  document.fontSize(20).font("Helvetica-Bold").text("SupplyLink Supplier Report");
  document.moveDown(0.4).fontSize(10).font("Helvetica").text(`Report period: ${report.range.from} to ${report.range.to}`);
  document.moveDown().fontSize(14).font("Helvetica-Bold").text("Summary");
  document.moveDown(0.3).fontSize(10).font("Helvetica")
    .text(`Supplier transactions: ${report.summary.orderCount}`)
    .text(`Purchasing total: ₱${report.summary.spend.toFixed(2)}`)
    .text(`Pending approval: ${report.summary.pendingCount}`)
    .text(`Received orders: ${report.summary.receivedCount}`);

  document.moveDown().fontSize(14).font("Helvetica-Bold").text("Spend by supplier");
  document.moveDown(0.3).fontSize(10).font("Helvetica");
  if (report.suppliers.length) {
    for (const supplier of report.suppliers) {
      document.text(`${supplier.name} - ${supplier.orderCount} records - ₱${supplier.spend.toFixed(2)}`);
    }
  } else {
    document.text("No purchasing activity in this period.");
  }

  document.moveDown().fontSize(14).font("Helvetica-Bold").text("Supplier activity");
  document.moveDown(0.3).fontSize(10).font("Helvetica");
  if (orders.length) {
    for (const order of orders) {
      document.font("Helvetica-Bold").text(order.orderNumber);
      document.font("Helvetica").text(
        `${order.createdAt.toISOString().slice(0, 10)} | ${order.Supplier.name} | ${order.status} | ₱${Number(order.totalAmount).toFixed(2)}`,
        { indent: 12 }
      );
      document.moveDown(0.4);
    }
  } else {
    document.text("No supplier activity in this period.");
  }
  document.end();
  });
};

export const exportSupplierReportPdf = async (req, res, next) => {
  try {
    const report = await getReportOrRedirect(req, res);
    if (!report) return;
    const buffer = await createPdfReport(report);
    res.set({
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="supplylink-suppliers-${report.range.from}-to-${report.range.to}.pdf"`
    });
    res.send(buffer);
  } catch (error) {
    next(error);
  }
};
