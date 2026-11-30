import { Op } from "sequelize";
import { Supplier } from "../models/index.js";

export const dashboardPage = async (req, res, next) => {
  try {
    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);
    const [supplierCount, emailSupplierCount, recentSupplierCount, recentSuppliers] = await Promise.all([
      Supplier.count(),
      Supplier.count({ where: { email: { [Op.ne]: null } } }),
      Supplier.count({ where: { createdAt: { [Op.gte]: monthStart } } }),
      Supplier.findAll({
        order: [["createdAt", "DESC"]],
        limit: 6
      })
    ]);

    res.render("dashboard", {
      title: "Dashboard",
      activePage: "dashboard",
      supplierCount,
      emailSupplierCount,
      recentSupplierCount,
      recentSuppliers
    });
  } catch (error) {
    next(error);
  }
};
