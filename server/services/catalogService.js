/**
 * Builds a clean MongoDB query filter from catalog search & filter parameters.
 */
export function buildCatalogFilter({ search, category, availableOnly }) {
  const filter = {};

  if (category && category !== "All") {
    filter.category = category;
  }

  if (availableOnly === "true" || availableOnly === true) {
    filter.availableCopies = { $gt: 0 };
  }

  if (search && String(search).trim()) {
    const escaped = String(search)
      .trim()
      .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escaped, "i");
    filter.$or = [
      { title: regex },
      { author: regex },
      { isbn: regex },
      { callNumber: regex },
      { category: regex },
    ];
  }

  return filter;
}
