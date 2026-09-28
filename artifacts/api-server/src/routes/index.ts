import { Router, type IRouter } from "express";
import aiRouter from "./ai";
import healthRouter from "./health";
import scrapbookRouter from "./scrapbook";
import accessRouter from "./access";

const router: IRouter = Router();

router.use(healthRouter);
router.use(aiRouter);
router.use(scrapbookRouter);
router.use(accessRouter);

export default router;
