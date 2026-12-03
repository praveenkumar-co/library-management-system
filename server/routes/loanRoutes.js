import { Router } from "express";
import { getAllLoans, getMyLoans, issueBook, returnBook } from "../controllers/loanController.js";
import { protect, requireRole } from "../middlewares/authMiddleware.js";

const router = Router();

router.use(protect);

router.post("/issue", issueBook);
router.post("/:id/return", returnBook);
router.get("/my", getMyLoans);
router.get("/all", requireRole("librarian"), getAllLoans);

export default router;
