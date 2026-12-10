import { itemHandlers, RESOURCES } from "@/lib/api/admin-content";

// GET / PATCH / DELETE /api/admin/categories/:id   (admin only)

const handlers = itemHandlers(RESOURCES.categories);

export const GET = handlers.GET;
export const PATCH = handlers.PATCH;
export const DELETE = handlers.DELETE;
