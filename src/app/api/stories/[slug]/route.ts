import type { NextRequest } from "next/server";

import { dbError, fail, handle, isSlug, notFound, ok } from "@/lib/api/http";
import { STORY_COLUMNS, toPublicStory } from "@/lib/api/public-content";
import { createPublicClient } from "@/lib/supabase/server";

// GET /api/stories/:slug: one published story, including its Markdown content.
export const GET = handle(
  "GET /api/stories/[slug]",
  async (_request: NextRequest, ctx: RouteContext<"/api/stories/[slug]">) => {
    const { slug } = await ctx.params;
    if (!isSlug(slug)) return fail(400, "invalid_request", "Story slug is not valid.");

    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("stories")
      .select(STORY_COLUMNS)
      .eq("slug", slug)
      .eq("status", "published")
      .maybeSingle();

    if (error) return dbError(error, "GET /api/stories/[slug]");
    if (!data) return notFound("Story");
    return ok(toPublicStory(data));
  },
);
