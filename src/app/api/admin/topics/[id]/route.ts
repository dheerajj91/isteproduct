import { itemHandlers, RESOURCES } from "@/lib/api/admin-content";

// GET / PATCH / DELETE /api/admin/topics/:id   (admin only)
// DELETE answers 409 while a story or alert still uses the topic.
const handlers = itemHandlers(RESOURCES.topics);

export const GET = handlers.GET;
export const PATCH = handlers.PATCH;
export const DELETE = handlers.DELETE;
