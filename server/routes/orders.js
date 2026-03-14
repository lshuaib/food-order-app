const express = require('express');
const router = express.Router();
const db = require('../db/init');
const { v4: uuidv4 } = require('uuid');
const { verifyToken, isAdmin } = require('../middleware/auth');

// 生成订单编号
function generateOrderNo() {
  const now = new Date();
  const date = now.toISOString().slice(0, 10).replace(/-/g, '');
  const short = uuidv4().slice(0, 6).toUpperCase();
  return `ORD-${date}-${short}`;
}

// 获取订单列表
router.get('/', verifyToken, (req, res) => {
  try {
    const { user_id } = req.query;
    let orders;
    if (req.user.role === 'admin') {
      if (user_id) {
        orders = db.prepare('SELECT o.*, u.name as customer_name FROM orders o LEFT JOIN users u ON o.user_id = u.id WHERE o.user_id = ? ORDER BY o.created_at DESC').all(user_id);
      } else {
        orders = db.prepare('SELECT o.*, u.name as customer_name FROM orders o LEFT JOIN users u ON o.user_id = u.id ORDER BY o.created_at DESC').all();
      }
    } else {
      orders = db.prepare('SELECT o.*, u.name as customer_name FROM orders o LEFT JOIN users u ON o.user_id = u.id WHERE o.user_id = ? ORDER BY o.created_at DESC').all(req.user.id);
    }
    // 附带每个订单的明细（含菜品图片）
    const ordersWithItems = orders.map(order => {
      const items = db.prepare(`
        SELECT oi.*, d.image as dish_image
        FROM order_items oi
        LEFT JOIN dishes d ON oi.dish_id = d.id
        WHERE oi.order_id = ?
      `).all(order.id);
      return { ...order, items };
    });
    res.json({ success: true, data: ordersWithItems });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 获取所有下单人名称（用于后台筛选）
router.get('/customers/list', verifyToken, isAdmin, (req, res) => {
  try {
    const customers = db.prepare(`
      SELECT DISTINCT u.id, u.name as customer_name 
      FROM orders o 
      JOIN users u ON o.user_id = u.id 
      ORDER BY u.name
    `).all();
    res.json({ success: true, data: customers });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 获取今日订单统计 (按小时分布)
router.get('/stats/today', verifyToken, isAdmin, (req, res) => {
  try {
    const { userId } = req.query;
    
    let query = `
      SELECT 
        strftime('%H', created_at) as hour,
        COUNT(id) as count,
        COALESCE(SUM(total_price), 0) as revenue
      FROM orders
      WHERE date(created_at) = date('now', 'localtime')
    `;
    const params = [];
    
    if (userId && userId !== 'all') {
      query += ` AND user_id = ?`;
      params.push(userId);
    }
    
    query += ` GROUP BY hour ORDER BY hour ASC`;
    
    const rows = db.prepare(query).all(...params);
    res.json({ success: true, data: rows });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 获取近7日订单统计 (按日期分布)
router.get('/stats/recent', verifyToken, isAdmin, (req, res) => {
  try {
    const { userId } = req.query;
    
    let query = `
      SELECT 
        date(created_at) as date,
        COUNT(id) as count,
        COALESCE(SUM(total_price), 0) as revenue
      FROM orders
      WHERE date(created_at) >= date('now', '-6 days', 'localtime')
    `;
    const params = [];
    
    if (userId && userId !== 'all') {
      query += ` AND user_id = ?`;
      params.push(userId);
    }
    
    query += ` GROUP BY date ORDER BY date ASC`;
    
    const rows = db.prepare(query).all(...params);
    res.json({ success: true, data: rows });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 获取单个订单详情
router.get('/:id', verifyToken, (req, res) => {
  try {
    const order = db.prepare('SELECT o.*, u.name as customer_name FROM orders o LEFT JOIN users u ON o.user_id = u.id WHERE o.id = ?').get(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: '订单不存在' });
    }
    if (req.user.role !== 'admin' && order.user_id !== req.user.id) {
      return res.status(403).json({ success: false, message: '无权访问此订单' });
    }
    const items = db.prepare(`
      SELECT oi.*, d.image as dish_image
      FROM order_items oi
      LEFT JOIN dishes d ON oi.dish_id = d.id
      WHERE oi.order_id = ?
    `).all(order.id);
    res.json({ success: true, data: { ...order, items } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 创建订单
router.post('/', verifyToken, (req, res) => {
  try {
    const { items, note } = req.body;
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, message: '订单至少需要一个菜品' });
    }

    const orderNo = generateOrderNo();
    let totalPrice = 0;

    // 校验菜品并计算总价
    const validatedItems = items.map(item => {
      const dish = db.prepare('SELECT * FROM dishes WHERE id = ?').get(item.dish_id);
      if (!dish) {
        throw new Error(`菜品ID ${item.dish_id} 不存在`);
      }
      const qty = item.quantity || 1;
      totalPrice += dish.price * qty;
      return {
        dish_id: dish.id,
        dish_name: dish.name,
        price: dish.price,
        quantity: qty
      };
    });

    // 使用事务写入
    const now = new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Shanghai' }).replace('T', ' ');
    const insertOrder = db.transaction(() => {
      const orderResult = db.prepare(
        'INSERT INTO orders (order_no, user_id, total_price, status, note, created_at) VALUES (?, ?, ?, ?, ?, ?)'
      ).run(orderNo, req.user.id, totalPrice, 'pending', note || '', now);

      const orderId = orderResult.lastInsertRowid;
      const insertItem = db.prepare(
        'INSERT INTO order_items (order_id, dish_id, dish_name, price, quantity) VALUES (?, ?, ?, ?, ?)'
      );

      for (const item of validatedItems) {
        insertItem.run(orderId, item.dish_id, item.dish_name, item.price, item.quantity);
      }

      return orderId;
    });

    const orderId = insertOrder();
    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
    const orderItems = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(orderId);

    res.status(201).json({ success: true, data: { ...order, items: orderItems } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 更新订单状态
router.put('/:id/status', verifyToken, isAdmin, (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ['pending', 'received', 'served', 'completed', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: '无效的订单状态' });
    }

    const existing = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: '订单不存在' });
    }

    db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, req.params.id);
    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id);
    const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(order.id);
    res.json({ success: true, data: { ...order, items } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
