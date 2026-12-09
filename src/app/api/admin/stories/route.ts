import { collectionHandlers, RESOURCES } from "@/lib/api/admin-content";

// GET  /api/admin/stories  list (every status)  ·  POST /api/admin/stories  create
// Admin only. See docs/api.md and src/lib/api/admin-content.ts.
const handlers = collectionHandlers(RESOURCES.stories);

export const GET = handlers.GET;
export const POST = handlers.POST;
