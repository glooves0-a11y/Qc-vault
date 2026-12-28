import { Router, type IRouter } from "express";
import healthRouter from "./health";
import qualitlyRouter from "./qualitly";

const router: IRouter = Router();

router.use(healthRouter);
router.use(qualitlyRouter);

export default router;
