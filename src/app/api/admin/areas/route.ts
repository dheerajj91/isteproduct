import { collectionHandlers, RESOURCES } from "@/lib/api/admin-content";

// GET /api/admin/areas: the eight areas (admin only). Areas are fixed, so
// there is no POST; edit them with PATCH /api/admin/areas/:id.
const handlers = collectionHandlers(RESOURCES.areas);

export const GET = handlers.GET;
