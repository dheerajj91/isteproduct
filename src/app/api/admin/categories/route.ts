import { collectionHandlers, RESOURCES } from "@/lib/api/admin-content";

// GET  /api/admin/categories  list (every status)  ·  POST /api/admin/categories  create
// Admin only. See docs/api.md and src/lib/api/admin-content.ts.
const handlers = collectionHandlers(RESOURCES.categories);

export const GET = handlers.GET;
export const POST = handlers.POST;
