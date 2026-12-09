"use client";
import { newsPage as t } from "@/content/site";
import { PicturePlaceholder } from "@/components/ui/PicturePlaceholder";
import { markUpdatesRead, useReadUpdateIds } from "@/lib/browser-data";
import { isNewUpdate } from "@/lib/news";
import type { Alert } from "@/lib/types";
import { toast } from "@/lib/ui-store";
import { CategoryPill } from "./StoryParts";

/** A local update (from getAlerts()) with its area and topic names looked up. */
export type Update = Alert & { areaName: string; topicName: string };

/** The design's "Local updates" box: short notices with a "new" dot and "Mark all read". */
export function LocalUpdates({ updates, today }: { updates: Update[]; today: number | null }) {
  const readIds = useReadUpdateIds();
  // "new" needs today's date, which is only known in the browser
  const isNew = (u: Update) => today !== null && isNewUpdate(u, today, readIds);
  const unread = updates.filter(isNew);

  return (
    <aside className="self-start rounded-xl border-x border-b border-t-[6px] border-line border-t-gold bg-paper p-[26px] transition-transform duration-300 rotate-[.6deg] hover:-translate-y-1.5 hover:rotate-0 hover:animate-wiggle">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2.5">
        <h2 className="text-[26px]">{t.updates.title}</h2>
        <button
          type="button"
          aria-disabled={unread.length === 0}
          onClick={() => {
            if (unread.length === 0) return;
            markUpdatesRead(unread.map((u) => u.id));
            toast(t.updates.markedToast);
          }}
          className="min-h-11 cursor-pointer text-sm font-bold text-verm-dark underline underline-offset-4 aria-disabled:cursor-default aria-disabled:opacity-50"
        >
          {unread.length ? t.updates.markRead(unread.length) : t.updates.allRead}
        </button>
      </div>

      {updates.map((u, i) => (
        <div key={u.id} className="flex items-center gap-4 border-t border-line py-4">
          <PicturePlaceholder variant={i} className="h-16 w-20 shrink-0" />
          <div className="min-w-0">
            <b className="block text-[15px] leading-snug">
              {isNew(u) && (
                <span role="img" aria-label={t.updates.newDot} className="mr-[7px] inline-block h-2.5 w-2.5 rounded-full bg-new-dot align-middle shadow-[0_0_0_2px_var(--color-paper)]" />
              )}
              {u.title}
            </b>
            <p className="text-[13px] leading-snug text-grey">{u.message}</p>
            <small className="text-[13px] text-grey">{u.areaName}</small> <CategoryPill name={u.topicName} />
          </div>
        </div>
      ))}
      {updates.length === 0 && (
        <p className="rounded border-l-4 border-gold bg-cream px-2.5 py-1.5 text-[13px]">{t.updates.empty}</p>
      )}
    </aside>
  );
}
