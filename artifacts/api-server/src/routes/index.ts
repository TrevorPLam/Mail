import { Router, type IRouter } from "express";
import healthRouter from "./health";
import messagesRouter from "./messages";
import threadsRouter from "./threads";
import labelsRouter from "./labels";
import contactsRouter from "./contacts";
import draftsRouter from "./drafts";
import statsRouter from "./stats";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/messages", messagesRouter);
router.use("/threads", threadsRouter);
router.use("/labels", labelsRouter);
router.use("/contacts", contactsRouter);
router.use("/drafts", draftsRouter);
router.use("/stats", statsRouter);

export default router;
