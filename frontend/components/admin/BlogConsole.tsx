"use client";
import { notify } from "@/lib/notifications";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "@/components/shared/NavigationLink";
import { FolderOpen, Plus, LogOut, Pencil, ExternalLink } from "lucide-react";
import AdminNavigation from "@/components/admin/AdminNavigation";
import Container from "@/components/shared/Container";
import { adminRequest } from "@/lib/admin-api";
import BlogEditor, { newBlog, type EditorRecord } from "./BlogEditor";

type User = { name: string; email: string; role: string };
type BlogRow = {
  id: string;
  version: number;
  title: { en: string; ur?: string };
  slug: string;
  locale: "en" | "ur";
  status: string;
  details?: { category?: string };
};

const rowAction = "inline-flex min-h-11 items-center gap-2 px-2 text-sm font-semibold hover:bg-soft-gray disabled:opacity-50";

export default function BlogConsole() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<BlogRow[]>([]);
  const [editor, setEditor] = useState<EditorRecord | null>(null);
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const allowed =
    !!user && ["super_admin", "admin", "editor"].includes(user.role);
  useEffect(() => {
    let active = true;
    adminRequest<{ user: User }>("/auth/me")
      .then((result) => {
        if (active) setUser(result.user);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);
  const loadBlogs = useCallback(async () => {
    try {
      setRows(await adminRequest<BlogRow[]>(`/admin/blogs?page=${page}`));
    } catch (failure) {
      notify.error(
        failure instanceof Error
          ? failure.message
          : "Blogs could not be loaded.",
      );
    } finally {
      setBusy(false);
    }
  }, [page]);
  useEffect(() => {
    if (!allowed || editor) return;
    let active = true;
    adminRequest<BlogRow[]>(`/admin/blogs?page=${page}`)
      .then((result) => {
        if (active) setRows(result);
      })
      .catch((failure) => {
        if (active)
          notify.error(
            failure instanceof Error
              ? failure.message
              : "Blogs could not be loaded.",
          );
      })
      .finally(() => {
        if (active) setBusy(false);
      });
    return () => {
      active = false;
    };
  }, [allowed, editor, page]);
  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    const fields = new FormData(event.currentTarget);
    try {
      const result = await adminRequest<{ user: User }>("/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: fields.get("email"),
          password: fields.get("password"),
        }),
      });
      setUser(result.user);
      notify.success("Signed in successfully.");
    } catch (failure) {
      notify.error(failure instanceof Error ? failure.message : "Sign-in failed.");
    } finally {
      setBusy(false);
    }
  }
  async function logout() {
    setBusy(true);
    try {
      await adminRequest("/auth/logout", { method: "POST", body: "{}" });
      setUser(null);
      notify.success("Signed out successfully.");
      setEditor(null);
      setRows([]);
    } catch (failure) {
      notify.error(failure instanceof Error ? failure.message : "Sign-out failed.");
    } finally {
      setBusy(false);
    }
  }
  async function edit(id: string) {
    setBusy(true);
    try {
      setEditor(await adminRequest<EditorRecord>(`/admin/blogs/${id}`));
    } catch (failure) {
      notify.error(
        failure instanceof Error
          ? failure.message
          : "Blog could not be opened.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function act(row: BlogRow, action: "withdraw" | "delete") {
    if (
      !window.confirm(
        action === "delete"
          ? `Delete “${row.title[row.locale] || row.title.en}”? This removes the blog from the website.`
          : "Withdraw this blog from the website? You can edit and publish it again later.",
      )
    )
      return;
    setBusy(true);
    try {
      await adminRequest(
        action === "delete"
          ? `/admin/blogs/${row.id}`
          : `/admin/publication/blog/${row.id}`,
        {
          method: action === "delete" ? "DELETE" : "POST",
          body: JSON.stringify(
            action === "delete"
              ? { version: row.version }
              : {
                  version: row.version,
                  action: "withdraw",
                  releaseReviewed: true,
                },
          ),
        },
      );
      notify.result(action === "delete" ? "Blog deleted." : "Blog withdrawn.");
      await loadBlogs();
    } catch (failure) {
      notify.error(
        failure instanceof Error
          ? failure.message
          : "The change could not be completed.",
      );
    } finally {
      setBusy(false);
    }
  }
  if (loading)
    return (
      <Container className="py-16">
        <p role="status">Loading blog management…</p>
      </Container>
    );
  return (
    <Container className="py-5 sm:py-12">
      {allowed && <AdminNavigation />}
      {user && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-border pb-2">
          <p className="min-w-0 text-sm wrap-anywhere text-muted">
            {user.name} · {user.email}
          </p>
          <button
            type="button"
            disabled={busy}
            onClick={() => void logout()}
            className={`${rowAction} text-navy`}
          >
            <LogOut size={16} aria-hidden="true" />
            Sign out
          </button>
        </div>
      )}
      {!user ? (
        <form
          onSubmit={(event) => void login(event)}
          className="mx-auto max-w-md border border-border bg-white p-7 sm:p-9"
        >
          <p className="eyebrow">HRPF administration</p>
          <h1 className="mt-3 text-3xl">Sign in</h1>
          <p className="mt-3 text-sm text-muted">
            Use your administrator or editor account to manage blogs.
          </p>
          <label className="mt-6 block text-sm font-semibold">
            Email
            <input
              required
              type="email"
              name="email"
              autoComplete="username"
              className="mt-2 w-full border border-border px-3 py-2.5"
            />
          </label>
          <label className="mt-4 block text-sm font-semibold">
            Password
            <input
              required
              type="password"
              name="password"
              autoComplete="current-password"
              maxLength={200}
              className="mt-2 w-full border border-border px-3 py-2.5"
            />
          </label>
          <button
            disabled={busy}
            className="mt-6 w-full bg-navy px-5 py-3 text-sm font-semibold text-white hover:bg-teal-dark disabled:opacity-50"
          >
            {busy ? "Signing in…" : "Sign in"}
          </button>
        </form>
      ) : !allowed ? (
        <div className="border border-border bg-white p-8">
          <h1 className="text-2xl">Blog access required</h1>
          <p className="mt-3">
            Your account does not have permission to manage blogs.
          </p>
        </div>
      ) : editor ? (
        <BlogEditor
          initial={editor}
          onCancel={() => setEditor(null)}
          onSaved={(_record, message) => {
            setEditor(null);
            notify.result(message);
          }}
        />
      ) : (
        <>
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="eyebrow">Content management</p>
              <h1 className="mt-2 text-3xl sm:text-4xl">Blogs</h1>
              <p className="mt-3 text-sm text-muted">
                Write a complete article with photographs and sources. Save
                privately or publish it to the website.
              </p>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setEditor(newBlog());
              }}
              className="inline-flex items-center gap-2 bg-navy px-5 py-3 text-sm font-semibold text-white hover:bg-teal-dark disabled:opacity-50"
            >
              <Plus size={18} aria-hidden="true" />
              Add blog
            </button>
          </div>
          <div className="space-y-4">
            {rows.map((row) => (
              <article
                key={row.id}
                className="flex flex-col gap-3 border border-border bg-white p-4 sm:p-6 lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="min-w-0">
                  <span
                    className={`inline-block px-2 py-1 text-xs font-semibold ${row.status === "published" ? "bg-soft-gray text-teal-dark" : "bg-gold/15 text-navy"}`}
                  >
                    {row.status === "published" ? "Published" : "Draft"}
                  </span>
                  <h2 className="mt-3 text-xl wrap-anywhere">
                    {row.title[row.locale] || row.title.en}
                  </h2>
                  <p className="mt-2 text-sm text-muted">
                    {row.details?.category || "HRPF Blogs"}
                  </p>
                </div>
                <div className="-mx-2 flex shrink-0 flex-wrap gap-1 lg:mx-0 lg:max-w-1/2 lg:justify-end">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void edit(row.id)}
                    className={`${rowAction} text-teal-dark`}
                  >
                    <Pencil size={16} aria-hidden="true" />
                    Edit
                  </button>
                  {row.status === "published" && (
                    <>
                      <Link
                        href={`/blogs/${row.slug}${row.locale === "ur" ? "?locale=ur" : ""}`}
                        target="_blank"
                        rel="noopener"
                        className={`${rowAction} text-navy`}
                      >
                        View
                        <ExternalLink size={15} aria-hidden="true" />
                      </Link>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void act(row, "withdraw")}
                        className={`${rowAction} text-navy`}
                      >
                        Withdraw
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void act(row, "delete")}
                    className={`${rowAction} text-red-dark`}
                  >
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
          {!rows.length && !busy && (
            <div className="border border-border bg-white p-12 text-center">
              <FolderOpen
                className="mx-auto mb-4 text-teal-dark"
                size={32}
                aria-hidden="true"
              />
              <h2 className="text-xl">No blogs on this page</h2>
              <p className="mt-3 text-sm text-muted">
                Add your first blog or return to the previous page.
              </p>
            </div>
          )}
          {busy && (
            <p role="status" className="mt-5 text-sm text-muted">
              Loading…
            </p>
          )}
          <div className="mt-6 flex items-center justify-between gap-4">
            <button
              type="button"
              disabled={page === 1 || busy}
              className="min-h-11 border border-border px-4 py-2 text-sm disabled:opacity-40"
              onClick={() => {
                setBusy(true);
                setPage((value) => value - 1);
              }}
            >
              Previous
            </button>
            <span className="text-sm">Page {page}</span>
            <button
              type="button"
              disabled={rows.length < 20 || busy || page >= 1000}
              className="min-h-11 border border-border px-4 py-2 text-sm disabled:opacity-40"
              onClick={() => {
                setBusy(true);
                setPage((value) => value + 1);
              }}
            >
              Next
            </button>
          </div>
        </>
      )}
    </Container>
  );
}
