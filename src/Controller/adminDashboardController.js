import { Op, QueryTypes } from "sequelize";
import { sequelize } from "../Database/db.js";
import { Order } from "../Model/orderModel.js";

const RANGE_MAP = {
  "7d": 7,
  "30d": 30,
};
const PENDING_STATUSES = ["ORDER_RECEIVED", "PREPARING", "READY"];

const getRangeStart = (range) => {
  const days = RANGE_MAP[range] || 7;
  const start = new Date();
  start.setDate(start.getDate() - days);
  return start;
};

export const getDashboardStats = async (req, res) => {
  try {
    const range = req.query.range || "7d";
    const startDate = getRangeStart(range);
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const todayOrders = await Order.count({
      where: { createdAt: { [Op.gte]: todayStart } },
    });

    const pendingOrders = await Order.count({
      where: { status: { [Op.in]: PENDING_STATUSES } },
    });

    const revenue = await Order.sum("totalAmount", {
      where: { status: "COMPLETED", createdAt: { [Op.gte]: todayStart } },
    }) || 0;

    const customersToday = await sequelize.query(
      `
      SELECT COUNT(DISTINCT "userId") as count
      FROM orders
      WHERE "createdAt" >= :start
      `,
      { replacements: { start: todayStart }, type: QueryTypes.SELECT }
    );

    const avgPrepMs = await Order.findAll({
      attributes: [
        [sequelize.fn("AVG", sequelize.literal("EXTRACT(EPOCH FROM (\"updatedAt\" - \"createdAt\"))")), "avgSeconds"],
      ],
      where: { status: "COMPLETED", createdAt: { [Op.gte]: startDate } },
      raw: true,
    });
    const avgSeconds = Number(avgPrepMs?.[0]?.avgSeconds || 0);
    const avgPrepMinutes = Math.round(avgSeconds / 60);

    const busiestHours = await sequelize.query(
      `
      SELECT EXTRACT(HOUR FROM "createdAt") as hour, COUNT(*) as orders
      FROM orders
      WHERE "createdAt" >= :start
      GROUP BY hour
      ORDER BY hour ASC
      `,
      { replacements: { start: startDate }, type: QueryTypes.SELECT }
    );

    const topItems = await sequelize.query(
      `
      SELECT mi.name as name, SUM(oi.quantity) as qty
      FROM order_items oi
      JOIN menu_items mi ON mi.id = oi."menuItemId"
      JOIN orders o ON o.id = oi."orderId"
      WHERE o."createdAt" >= :start AND o.status != 'CANCELLED'
      GROUP BY mi.name
      ORDER BY qty DESC
      LIMIT 5
      `,
      { replacements: { start: startDate }, type: QueryTypes.SELECT }
    );

    const recentOrders = await sequelize.query(
      `
      SELECT o.id, 
             COALESCE(u."firstName" || ' ' || u."lastName", 'Guest') as customer, 
             COALESCE(SUM(oi.quantity), 0) || ' items' as items, 
             o."totalAmount" as total, 
             o.status
      FROM orders o
      LEFT JOIN users u ON u.id = o."userId"
      LEFT JOIN order_items oi ON oi."orderId" = o.id
      GROUP BY o.id, u."firstName", u."lastName", o."totalAmount", o.status, o."createdAt"
      ORDER BY o."createdAt" DESC
      LIMIT 5
      `,
      { type: QueryTypes.SELECT }
    );

    res.status(200).send({
      data: {
        todayOrders,
        pendingOrders,
        revenue: Number(revenue),
        customersToday: Number(customersToday?.[0]?.count || 0),
        avgPrepMinutes,
        busiestHours,
        topItems,
        recentOrders,
      },
    });
  } catch (e) {
    console.error('Dashboard error:', e);
    res.status(500).send({ message: e.message });
  }
};
