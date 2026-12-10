"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";

import { api } from "../_lib/api";
import { useFeedback } from "./feedback";
import { Button, EmptyState, ErrorNote, PageHeader } from "./ui";

type Category = { id: string; name: string; slug: string; category_type: "place" | "event" };

export function CategoriesManager() {
  return (
    <>
      <PageHeader
        eyebrow="Library"
        title="Categories"
        description="Tags used to filter places and events on the website. Place and event categories are separate lists."
      />
      <div className="adm-grid-2" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))" }}>
        <CategoryPanel type="place" title="Place categories" />
        <CategoryPanel type="event" title="Event categories" />
      </div>
    </>
  );
}

function CategoryPanel({ type, title }: { type: "place" | "event"; title: string }) {
  const { toast, confirm } = useFeedback();
  const [items, setItems] = useState<Category[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<{ id: string; name: string; slug: string } | null>(null);
  const [rowError, setRowError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const r = await api<Category[]>(`/api/admin/categories?type=${type}&limit=100`);
    if (r.ok) setItems(r.data);
    else setError(r.error.message);
  }, [type]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial fetch
    load();
  }, [load]);

  const describe = (r: { status: number; error: { message: string; details?: { fields?: Record<string, string> } } }) =>
    r.status === 409 ? "A category with that slug already exists." : (Object.values(r.error.details?.fields ?? {})[0] ?? r.error.message);

  async function add(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) return;
    setAdding(true);
    const r = await api<Category>("/api/admin/categories", {
      method: "POST",
      json: { name: name.trim(), category_type: type },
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
    const r = await api<Category>(`/api/admin/categories/${editing.id}`, {
      method: "PATCH",
      json: { name: editing.name.trim(), slug: editing.slug.trim() },
    });
    if (!r.ok) return setRowError(describe(r));
    setEditing(null);
    setRowError(null);
    toast("Category updated.");
    load();
  }

  async function remove(item: Category) {
    const ok = await confirm({
      title: "Delete this category?",
      message: (
        <>
          <strong>{item.name}</strong> will be removed from every {type} it is tagged on. The {type}s themselves are not
          deleted.
        </>
      ),
      confirmLabel: "Delete",
      danger: true,
    });
    if (!ok) return;
    const r = await api(`/api/admin/categories/${item.id}`, { method: "DELETE" });
    if (!r.ok) return toast(r.error.message, "error");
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
          placeholder={type === "place" ? "e.g. Cafés" : "e.g. Live music"}
          aria-label={`New ${type} category name`}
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
        <EmptyState title="No categories yet" />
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
