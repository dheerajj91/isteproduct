"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";

import { api } from "../_lib/api";
import { useFeedback } from "./feedback";
import { Button, EmptyState, ErrorNote, PageHeader } from "./ui";

type Category = { id: string; name: string; slug: string };

/** One list in this screen: place categories, event categories, or News topics. */
type ListKind = {
  key: string;
  title: string;
  /** Singular name used in messages, e.g. "category". */
  noun: string;
  list: string;
  endpoint: string;
  extra: Record<string, string>;
  placeholder: string;
  deleteNote: (name: string) => React.ReactNode;
};

const LISTS: ListKind[] = [
  {
    key: "place",
    title: "Place categories",
    noun: "category",
    list: "/api/admin/categories?type=place&limit=100",
    endpoint: "/api/admin/categories",
    extra: { category_type: "place" },
    placeholder: "e.g. Cafés",
    deleteNote: (name) => (
      <>
        <strong>{name}</strong> will be removed from every place it is tagged on. The places themselves are not deleted.
      </>
    ),
  },
  {
    key: "event",
    title: "Event categories",
    noun: "category",
    list: "/api/admin/categories?type=event&limit=100",
    endpoint: "/api/admin/categories",
    extra: { category_type: "event" },
    placeholder: "e.g. Live music",
    deleteNote: (name) => (
      <>
        <strong>{name}</strong> will be removed from every event it is tagged on. The events themselves are not deleted.
      </>
    ),
  },
  {
    key: "topic",
    title: "News topics",
    noun: "topic",
    list: "/api/admin/topics?limit=100",
    endpoint: "/api/admin/topics",
    extra: {},
    placeholder: "e.g. Monsoon updates",
    deleteNote: (name) => (
      <>
        <strong>{name}</strong> can only be deleted when no story or alert uses it. Change their topic first.
      </>
    ),
  },
];

export function CategoriesManager() {
  return (
    <>
      <PageHeader
        eyebrow="Library"
        title="Categories"
        description="Categories filter places and events on the website. Topics are the News filters for stories and alerts. Each is a separate list."
      />
      <div className="adm-grid-2" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))" }}>
        {LISTS.map((l) => (
          <CategoryPanel key={l.key} kind={l} />
        ))}
      </div>
    </>
  );
}

function CategoryPanel({ kind }: { kind: ListKind }) {
  const { key: type, title, noun } = kind;
  const { toast, confirm } = useFeedback();
  const [items, setItems] = useState<Category[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<{ id: string; name: string; slug: string } | null>(null);
  const [rowError, setRowError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const r = await api<Category[]>(kind.list);
    if (r.ok) setItems(r.data);
    else setError(r.error.message);
  }, [kind.list]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial fetch
    load();
  }, [load]);

  const describe = (r: { status: number; error: { message: string; details?: { fields?: Record<string, string> } } }) =>
    r.status === 409 ? `A ${noun} with that slug already exists.` : (Object.values(r.error.details?.fields ?? {})[0] ?? r.error.message);

  async function add(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) return;
    setAdding(true);
    const r = await api<Category>(kind.endpoint, {
      method: "POST",
      json: { name: name.trim(), ...kind.extra },
    });
    setAdding(false);
    if (!r.ok) return toast(describe(r), "error");
    setName("");
    toast(`Added “${r.data.name}”.`);
    load();
  }

  async function saveEdit(event: FormEvent) {
    event.preventDefault();
    if (!editing) return;
    const r = await api<Category>(`${kind.endpoint}/${editing.id}`, {
      method: "PATCH",
      json: { name: editing.name.trim(), slug: editing.slug.trim() },
    });
    if (!r.ok) return setRowError(describe(r));
    setEditing(null);
    setRowError(null);
    toast(`${noun[0].toUpperCase()}${noun.slice(1)} updated.`);
    load();
  }

  async function remove(item: Category) {
    const ok = await confirm({
      title: `Delete this ${noun}?`,
      message: kind.deleteNote(item.name),
      confirmLabel: "Delete",
      danger: true,
    });
    if (!ok) return;
    const r = await api(`${kind.endpoint}/${item.id}`, { method: "DELETE" });
    if (!r.ok) {
      const inUse = r.status === 409 && noun === "topic";
      return toast(inUse ? `“${item.name}” is still used by a story or alert.` : r.error.message, "error");
    }
    toast(`Deleted “${item.name}”.`);
    load();
  }

  return (
    <section className="adm-card" aria-labelledby={`cat-${type}`}>
      <div className="adm-card-head">
        <h2 id={`cat-${type}`} className="adm-card-title">
          {title} {items ? <span style={{ color: "var(--muted)" }}>· {items.length}</span> : null}
        </h2>
      </div>
      <form onSubmit={add} className="adm-card-pad" style={{ display: "flex", gap: 8, borderBottom: "1px solid var(--line)" }}>
        <input
          className="adm-input"
          placeholder={kind.placeholder}
          aria-label={`New ${title.toLowerCase()} name`}
          maxLength={60}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <Button type="submit" variant="primary" icon="plus" busy={adding} disabled={!name.trim()}>
          Add
        </Button>
      </form>
      {error ? <ErrorNote>{error}</ErrorNote> : null}
      {items === null ? (
        <div className="adm-card-pad">
          <div className="adm-skeleton" style={{ height: 14, width: "50%" }} />
        </div>
      ) : items.length === 0 ? (
        <EmptyState title={`No ${noun === "topic" ? "topics" : "categories"} yet`} />
      ) : (
        <ul className="adm-feed">
          {items.map((item) =>
            editing?.id === item.id ? (
              <li key={item.id}>
                <form onSubmit={saveEdit} className="adm-card-pad" style={{ display: "grid", gap: 8 }}>
                  <input
                    className="adm-input"
                    aria-label="Name"
                    maxLength={60}
                    value={editing.name}
                    onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  />
                  <div className="adm-input-prefix">
                    <span>slug</span>
                    <input
                      className="adm-input"
                      aria-label="Slug"
                      value={editing.slug}
                      onChange={(e) => setEditing({ ...editing, slug: e.target.value.toLowerCase() })}
                    />
                  </div>
                  {rowError ? <p className="adm-error">{rowError}</p> : null}
                  <div style={{ display: "flex", gap: 6 }}>
                    <Button type="submit" size="sm" variant="primary">
                      Save
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setEditing(null);
                        setRowError(null);
                      }}
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
              </li>
            ) : (
              <li key={item.id}>
                <div className="adm-feed-item">
                  <div className="adm-feed-main">
                    <div className="adm-feed-title">{item.name}</div>
                    <div className="adm-feed-sub">{item.slug}</div>
                  </div>
                  <Button size="sm" variant="ghost" onClick={() => setEditing({ id: item.id, name: item.name, slug: item.slug })}>
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="danger-ghost"
                    icon="trash"
                    aria-label={`Delete ${item.name}`}
                    onClick={() => remove(item)}
                  />
                </div>
              </li>
            ),
          )}
        </ul>
      )}
    </section>
  );
}
