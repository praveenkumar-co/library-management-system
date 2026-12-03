import { Router } from "express";
import {
  createBook,
  deleteBook,
  getBookById,
  listBooks,
  updateBook,
} from "../controllers/bookController.js";
import { protect, requireRole } from "../middlewares/authMiddleware.js";

const router = Router();

router.use(protect);

router.get("/", listBooks);
router.get("/:id", getBookById);
router.post("/", requireRole("librarian"), createBook);
router.put("/:id", requireRole("librarian"), updateBook);
router.delete("/:id", requireRole("librarian"), deleteBook);

export default router;
