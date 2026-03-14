const express = require('express');
const router = express.Router();
const db = require('../db/init');
const { verifyToken, isAdmin } = require('../middleware/auth');

// 获取菜品列表
router.get('/', (req, res) => {
  try {
    const { category } = req.query;
    let dishes;
    
    const queryBase = `
      SELECT d.*, IFNULL(SUM(CASE WHEN o.status != 'cancelled' THEN oi.quantity ELSE 0 END), 0) as sales 
      FROM dishes d 
      LEFT JOIN order_items oi ON d.id = oi.dish_id 
      LEFT JOIN orders o ON oi.order_id = o.id
    `;
    const groupBy = `GROUP BY d.id ORDER BY d.created_at DESC`;

    if (category && category !== '全部') {
      dishes = db.prepare(`${queryBase} WHERE d.category = ? ${groupBy}`).all(category);
    } else {
      dishes = db.prepare(`${queryBase} ${groupBy}`).all();
    }
    
    res.json({ success: true, data: dishes });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 获取菜品分类列表
router.get('/categories', (req, res) => {
  try {
    const categories = db.prepare('SELECT DISTINCT category FROM dishes ORDER BY category').all();
    res.json({ success: true, data: categories.map(c => c.category) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 获取单个菜品详情
router.get('/:id', (req, res) => {
  try {
    const dish = db.prepare(`
      SELECT d.*, IFNULL(SUM(CASE WHEN o.status != 'cancelled' THEN oi.quantity ELSE 0 END), 0) as sales 
      FROM dishes d 
      LEFT JOIN order_items oi ON d.id = oi.dish_id 
      LEFT JOIN orders o ON oi.order_id = o.id
      WHERE d.id = ? 
      GROUP BY d.id
    `).get(req.params.id);
    
    if (!dish) {
      return res.status(404).json({ success: false, message: '菜品不存在' });
    }
    res.json({ success: true, data: dish });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 新增菜品
router.post('/', verifyToken, isAdmin, (req, res) => {
  try {
    const { name, price, category, image, description, recipe } = req.body;
    if (!name || price === undefined) {
      return res.status(400).json({ success: false, message: '菜品名称和价格为必填项' });
    }
    const result = db.prepare(
      'INSERT INTO dishes (name, price, category, image, description, recipe) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(name, price, category || '其他', image || '', description || '', recipe || '');
    
    const dish = db.prepare('SELECT * FROM dishes WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ success: true, data: dish });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 更新菜品
router.put('/:id', verifyToken, isAdmin, (req, res) => {
  try {
    const { name, price, category, image, description, recipe } = req.body;
    const existing = db.prepare('SELECT * FROM dishes WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: '菜品不存在' });
    }
    db.prepare(
      'UPDATE dishes SET name = ?, price = ?, category = ?, image = ?, description = ?, recipe = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
    ).run(
      name || existing.name,
      price !== undefined ? price : existing.price,
      category || existing.category,
      image !== undefined ? image : existing.image,
      description !== undefined ? description : existing.description,
      recipe !== undefined ? recipe : existing.recipe,
      req.params.id
    );
    
    const dish = db.prepare('SELECT * FROM dishes WHERE id = ?').get(req.params.id);
    res.json({ success: true, data: dish });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 删除菜品
router.delete('/:id', verifyToken, isAdmin, (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM dishes WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: '菜品不存在' });
    }
    db.prepare('DELETE FROM dishes WHERE id = ?').run(req.params.id);
    res.json({ success: true, message: '删除成功' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
