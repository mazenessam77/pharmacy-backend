import { Router } from 'express';
import * as orderController from '../controllers/order.controller';
import { authenticate } from '../middleware/authenticate';
import { authorize } from '../middleware/authorize';
import { validate } from '../middleware/validate';
import { createOrderSchema, cancelOrderSchema, updateOrderStatusSchema } from '../validations/order.validation';
import { confirmDeliverySchema, createDisputeSchema } from '../validations/proofOfDelivery.validation';
import * as podController from '../controllers/proofOfDelivery.controller';
import { deliveryOtpIssueLimiter, deliveryOtpVerifyLimiter } from '../middleware/rateLimiter';

const router = Router();

router.use(authenticate);

router.post('/', authorize('patient'), validate(createOrderSchema), orderController.createOrder);
router.get('/', authorize('patient', 'pharmacy'), orderController.getOrders);
router.get('/:id', authorize('patient', 'pharmacy', 'admin'), orderController.getOrderById);
router.put('/:id/cancel', authorize('patient'), orderController.cancelOrder);
router.put('/:id/status', authorize('pharmacy'), validate(updateOrderStatusSchema), orderController.updateOrderStatus);
router.post('/:id/reorder', authorize('patient'), orderController.reorder);
router.get('/:id/reorder-context', authorize('patient'), orderController.getReorderContext);

// Proof of delivery: the patient holds a one-time code; the accepted pharmacy
// confirms delivery with it. Disputes let the patient report non-delivery.
router.post('/:id/delivery-code', authorize('patient'), deliveryOtpIssueLimiter, podController.requestDeliveryCode);
router.post('/:id/confirm-delivery', authorize('pharmacy'), deliveryOtpVerifyLimiter, validate(confirmDeliverySchema), podController.confirmDelivery);
router.post('/:id/disputes', authorize('patient'), validate(createDisputeSchema), podController.createDispute);
router.get('/:id/disputes', authorize('patient', 'pharmacy', 'admin'), podController.getOrderDisputes);

export default router;
