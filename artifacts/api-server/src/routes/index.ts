import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import theoriesRouter from "./theories";
import storiesRouter from "./stories";
import reportsRouter from "./reports";
import adminRouter from "./admin";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(theoriesRouter);
router.use(storiesRouter);
router.use(reportsRouter);
router.use(adminRouter);

export default router;
