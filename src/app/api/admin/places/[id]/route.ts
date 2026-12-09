import { itemHandlers, RESOURCES } from "@/lib/api/admin-content";

// GET / PATCH / DELETE /api/admin/places/:id   (admin only)
// PATCH also publishes, unpublishes and archives: send { "status": "published" | "draft" | "archived" }.
const handlers = itemHandlers(RESOURCES.places);

export const GET = handlers.GET;
export const PATCH = handlers.PATCH;
export const DELETE = handlers.DELETE;
