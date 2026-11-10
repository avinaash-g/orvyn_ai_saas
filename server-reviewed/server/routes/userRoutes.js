import express from 'express';
import {
  getPublishedCreations,
  getUserCreations,
  toggleLikeCreation,
  upgradeUserPlan
} from '../controllers/userController.js';
import { auth } from '../middlewares/auth.js';
import { apiLimiter } from '../middlewares/rateLimit.js';

const userRouter = express.Router();

userRouter.use(apiLimiter);

userRouter.get('/get-user-creations', auth, getUserCreations);
userRouter.get('/get-published-creations', auth, getPublishedCreations);
userRouter.post('/toggle-like-creation', auth, toggleLikeCreation);



userRouter.post('/upgrade-plan', auth, upgradeUserPlan);

export default userRouter;
