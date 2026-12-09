import { collectionHandlers, RESOURCES } from "@/lib/api/admin-content";

// GET  /api/admin/events  list (every status)  ·  POST /api/admin/events  create
// Admin only. See docs/api.md and src/lib/api/admin-content.ts.
const handlers = collectionHandlers(RESOURCES.events);

export const GET = handlers.GET;
export const POST = handlers.POST;
