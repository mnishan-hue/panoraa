import { Router, type IRouter } from "express";
import healthRouter from "./health";
import enrichRouter from "./enrich";
import photoRouter from "./photo";
import tleRouter from "./tle";
import airportsRouter from "./airports";
import usersRouter from "./users";
import subscriptionsRouter from "./subscriptions";
import couponsRouter from "./coupons";
import sessionsRouter from "./sessions";
import adminRouter from "./admin";
import statsRouter from "./stats";

const router: IRouter = Router();

router.use(healthRouter);
router.use(enrichRouter);
router.use(photoRouter);
router.use(tleRouter);
router.use(airportsRouter);
router.use(usersRouter);
router.use(subscriptionsRouter);
router.use(couponsRouter);
router.use(sessionsRouter);
router.use(adminRouter);
router.use(statsRouter);

export default router;
