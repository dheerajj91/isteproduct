import { collectionHandlers, RESOURCES } from "@/lib/api/admin-content";

// GET  /api/admin/places  list (every status)  ·  POST /api/admin/places  create
// Admin only. See docs/api.md and src/lib/api/admin-content.ts.
const handlers = collectionHandlers(RESOURCES.places);

export const GET = handlers.GET;
export const POST = handlers.POST;
