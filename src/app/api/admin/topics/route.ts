import { collectionHandlers, RESOURCES } from "@/lib/api/admin-content";

// GET (list) / POST (create) /api/admin/topics   (admin only)
// Topics are the News filter chips for stories and alerts (005_v29_content_fields.sql).
const handlers = collectionHandlers(RESOURCES.topics);

export const GET = handlers.GET;
export const POST = handlers.POST;
