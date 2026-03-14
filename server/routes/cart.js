const express = require('express');
const router = express.Router();
const db = require('../db/init');
const { verifyToken } = require('../middleware/auth');

// 获取当前用户的购物车列表
router.get('/', verifyToken, (req, res) => {
  try {
    const userId = req.user.id;
    const cartItems = db.prepare(`
      SELECT c.id as cart_id, c.dish_id, c.quantity, d.name as dish_name, d.price, d.image 
      FROM cart c
      JOIN dishes d ON c.dish_id = d.id
      WHERE c.user_id = ?
      ORDER BY c.updated_at DESC
    `).all(userId);
    res.json({ success: true, data: cartItems });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 添加商品到购物车
router.post('/', verifyToken, (req, res) => {
  try {
    const userId = req.user.id;
    const { dish_id, quantity = 1 } = req.body;

    if (!dish_id) {
      return res.status(400).json({ success: false, message: '菜品ID为必填项' });
    }

    const dish = db.prepare('SELECT * FROM dishes WHERE id = ?').get(dish_id);
    if (!dish) {
      return res.status(404).json({ success: false, message: '菜品不存在' });
    }

    const existing = db.prepare('SELECT * FROM cart WHERE user_id = ? AND dish_id = ?').get(userId, dish_id);

    if (existing) {
      db.prepare('UPDATE cart SET quantity = quantity + ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
        .run(quantity, existing.id);
    } else {
      db.prepare('INSERT INTO cart (user_id, dish_id, quantity) VALUES (?, ?, ?)')
        .run(userId, dish_id, quantity);
    }

    res.status(201).json({ success: true, message: '已加入购物车' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 更新购物车内某项数量
router.put('/:dish_id', verifyToken, (req, res) => {
  try {
    const userId = req.user.id;
    const dishId = req.params.dish_id;
    const { quantity } = req.body;

    if (quantity <= 0) {
      // 数量小于等于0直接删除
      db.prepare('DELETE FROM cart WHERE user_id = ? AND dish_id = ?').run(userId, dishId);
    } else {
      db.prepare('UPDATE cart SET quantity = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ? AND dish_id = ?')
        .run(quantity, userId, dishId);
    }

    res.json({ success: true, message: '购物车已更新' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 删除某项
router.delete('/:dish_id', verifyToken, (req, res) => {
  try {
    const userId = req.user.id;
    const dishId = req.params.dish_id;
    db.prepare('DELETE FROM cart WHERE user_id = ? AND dish_id = ?').run(userId, dishId);
    res.json({ success: true, message: '已从购物车移除' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 清空当前用户购物车
router.delete('/', verifyToken, (req, res) => {
  try {
    const userId = req.user.id;
    db.prepare('DELETE FROM cart WHERE user_id = ?').run(userId);
    res.json({ success: true, message: '购物车已清空' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
