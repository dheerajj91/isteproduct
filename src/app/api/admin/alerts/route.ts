import { collectionHandlers, RESOURCES } from "@/lib/api/admin-content";

// GET  /api/admin/alerts  list (every status)  ·  POST /api/admin/alerts  create
// Admin only. See docs/api.md and src/lib/api/admin-content.ts.
const handlers = collectionHandlers(RESOURCES.alerts);

export const GET = handlers.GET;
export const POST = handlers.POST;
