import { itemHandlers, RESOURCES } from "@/lib/api/admin-content";

// GET / PATCH /api/admin/areas/:id   (admin only). Areas cannot be deleted.

const handlers = itemHandlers(RESOURCES.areas);

export const GET = handlers.GET;
export const PATCH = handlers.PATCH;
