const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const { validateOrder, validateStatus, verifyBaristaPin } = require('../middlewares/validator');

router.post('/', validateOrder, orderController.createOrder);
router.get('/', verifyBaristaPin, orderController.getOrders);
router.put('/:id/status', verifyBaristaPin, validateStatus, orderController.updateOrderStatus);

module.exports = router;