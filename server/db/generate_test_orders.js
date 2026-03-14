const db = require('./init');

function getRandomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// 获取过去第 N 天的日期对象
function getPastDate(daysAgo) {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  return date;
}

// 格式化 datetime 用于 sqlite
function formatDateTime(date) {
  const pad = (n) => n.toString().padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

async function generateTestOrders() {
  console.log('开始生成测试订单数据...');

  // 1. 获取用户
  const users = db.prepare('SELECT id, username FROM users WHERE role = ?').all('user');
  if (users.length === 0) {
    console.log('没有找到普通用户，无法生成测试数据。');
    return;
  }
  console.log(`找到 ${users.length} 个测试用户。`);

  // 2. 获取所有菜品，用于随机构造订单
  const dishes = db.prepare('SELECT id, name, price FROM dishes').all();
  if (dishes.length === 0) {
    console.log('没有找到菜品数据，无法生成测试订单明细。');
    return;
  }

  const insertOrder = db.prepare(`
    INSERT INTO orders (order_no, user_id, total_price, status, created_at)
    VALUES (?, ?, ?, ?, ?)
  `);

  const insertOrderItem = db.prepare(`
    INSERT INTO order_items (order_id, dish_id, dish_name, price, quantity)
    VALUES (?, ?, ?, ?, ?)
  `);

  let totalOrdersGenerated = 0;

  db.transaction(() => {
    // 过去7天 (daysAgo: 0 = 今天, 1 = 昨天, ... 6 = 六天前)
    for (let daysAgo = 6; daysAgo >= 0; daysAgo--) {
      
      // 每天为每个用户随机生成不同数量的订单
      for (const user of users) {
        // 随机今天该用户下 1 - 5 单
        const ordersCount = getRandomInt(1, 4);
        
        for (let i = 0; i < ordersCount; i++) {
          const date = getPastDate(daysAgo);
          // 随机设置小时，让分布广一些 (例如 中午: 11-13， 晚上: 17-20，其他随机)
          const hourProb = Math.random();
          if (hourProb < 0.4) {
             date.setHours(getRandomInt(11, 13)); // 午高峰
          } else if (hourProb < 0.8) {
             date.setHours(getRandomInt(17, 20)); // 晚高峰
          } else {
             date.setHours(getRandomInt(8, 22));  // 其他时间
          }
          
          date.setMinutes(getRandomInt(0, 59));
          date.setSeconds(getRandomInt(0, 59));
          
          const createdAt = formatDateTime(date);
          const orderNo = `TEST${Date.now()}${getRandomInt(1000, 9999)}`;
          
          // 随机购买 1 - 3 种菜品
          const itemsCount = getRandomInt(1, 3);
          let totalPrice = 0;
          const selectedItems = [];
          
          for (let j = 0; j < itemsCount; j++) {
            const randomDish = dishes[getRandomInt(0, dishes.length - 1)];
            const quantity = getRandomInt(1, 3);
            totalPrice += randomDish.price * quantity;
            selectedItems.push({
               dish_id: randomDish.id,
               dish_name: randomDish.name,
               price: randomDish.price,
               quantity: quantity
            });
          }
          
          // 插入主订单记录
          const info = insertOrder.run(orderNo, user.id, totalPrice, 'completed', createdAt);
          const orderId = info.lastInsertRowid;
          
          // 插入订单明细记录
          for (const item of selectedItems) {
            insertOrderItem.run(orderId, item.dish_id, item.dish_name, item.price, item.quantity);
          }
          
          totalOrdersGenerated++;
        }
      }
    }
  })();

  console.log(`\n测试数据生成完毕！`);
  console.log(`- 共为 ${users.length} 个用户`);
  console.log(`- 在最近 7 天内`);
  console.log(`- 生成了 ${totalOrdersGenerated} 笔测试订单`);
}

generateTestOrders();
