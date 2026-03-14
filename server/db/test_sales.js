const db = require('./init');
const dishes = db.prepare(`
  SELECT d.id, d.name, IFNULL(SUM(CASE WHEN o.status != 'cancelled' THEN oi.quantity ELSE 0 END), 0) as sales 
  FROM dishes d 
  LEFT JOIN order_items oi ON d.id = oi.dish_id 
  LEFT JOIN orders o ON oi.order_id = o.id
  GROUP BY d.id
`).all();
console.log('Dishes sales:', dishes);

const orders = db.prepare('SELECT id, status FROM orders').all();
console.log('Orders:', orders);

const items = db.prepare('SELECT order_id, dish_id, quantity FROM order_items').all();
console.log('Items:', items);
