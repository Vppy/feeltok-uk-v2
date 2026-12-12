import React, { Fragment, useEffect, useState } from "react";
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  ChevronDown,
  Download,
  Heart,
  Shield,
  Users,
  Wind,
} from "lucide-react";
import { getAdminActivities, getAdminOverview, getAdminUsers, getUser } from "../lib/api.ts";
import { ActivityChart, EmotionChart, InviteFunnel, TopEmotions } from "./charts/Charts.jsx";

const e = React.createElement;
const EMOTIONS = ["Love", "Gratitude", "Apology", "Appreciation", "Mindfulness", "Thank You"];
const TONES = ["#A2646A", "#D6B294", "#F3C4C6", "#C9868D", "#B89A7A", "#E6A4A8"];

function go(p) {
  history.pushState({}, "", p);
  dispatchEvent(new PopStateEvent("popstate"));
}

function Guard() {
  const [allow, setAllow] = useState(false);
  const [load, setLoad] = useState(true);
  useEffect(() => {
    let live = true;
    getUser()
      .then((u) => {
        if (live) {
          setAllow((u?.roles || []).some((role) => String(role).toLowerCase() === "superadmin"));
          setLoad(false);
        }
      })
      .catch(() => {
        if (live) setLoad(false);
      });
    return () => {
      live = false;
    };
  }, []);
  return { allow, load };
}

function AdminShell({ active, children }) {
  return e(
    "div",
    { className: "admin-shell" },
    e(
      "aside",
      { className: "admin-sidebar" },
      e(
        "a",
        {
          className: "admin-brand",
          href: "/admin",
          onClick: (ev) => {
            ev.preventDefault();
            go("/admin");
          },
        },
        e("span", null, "f"),
        " FeelTok ",
        e("small", null, "ADMIN")
      ),
      e("div", { className: "admin-label" }, "Workspace"),
      e(
        "a",
        {
          className: "admin-nav " + (active === "Dashboard" ? "active" : ""),
          href: "/admin",
          onClick: (ev) => {
            ev.preventDefault();
            go("/admin");
          },
        },
        e(BarChart3, { size: 17 }),
        "Dashboard"
      ),
      e(
        "a",
        {
          className: "admin-nav " + (active === "Activities" ? "active" : ""),
          href: "/admin/activities",
          onClick: (ev) => {
            ev.preventDefault();
            go("/admin/activities");
          },
        },
        e(Activity, { size: 17 }),
        "Activities"
      ),
      e("div", { className: "admin-label" }, "Manage"),
      e(
        "a",
        {
          className: "admin-nav " + (active === "Users" ? "active" : ""),
          href: "/admin/users",
          onClick: (ev) => {
            ev.preventDefault();
            go("/admin/users");
          },
        },
        e(Users, { size: 17 }),
        "Users"
      ),
      e(
        "div",
        { className: "admin-side-bottom" },
        e(
          "a",
          {
            href: "/dashboard",
            onClick: (ev) => {
              ev.preventDefault();
              go("/dashboard");
            },
          },
          "← Back to app"
        )
      )
    ),
    e("main", { className: "admin-content" }, children)
  );
}

function Denied({ load }) {
  if (load) {
    return e(
      "div",
      { className: "admin-denied" },
      e("div", { className: "denied-skeleton" }),
      e("div", { className: "denied-skeleton" })
    );
  }
  return e(
    "div",
    { className: "admin-denied" },
    e("div", { className: "denied-icon" }, e(Shield, { size: 28 })),
    e("span", { className: "eyebrow" }, "Restricted"),
    e("h1", { className: "serif" }, "Superadmin access required."),
    e("p", { className: "muted" }, "Sign in with a superadmin account to view platform analytics."),
    e("button", { className: "btn btn-primary", onClick: () => go("/dashboard") }, "Back to dashboard")
  );
}

function AdminDashboard() {
  const { allow, load } = Guard();
  const [range, setRange] = useState("30d");
  const [overview, setOverview] = useState(null);
  const [err, setErr] = useState("");
  const [fetching, setFetching] = useState(false);

  useEffect(() => {
    if (!allow) return;
    let live = true;
    setFetching(true);
    setErr("");
    getAdminOverview(range).then((res) => {
      if (!live) return;
      setFetching(false);
      if (res.error) setErr(res.error.message || "Could not load admin overview.");
      else setOverview(res.data || null);
    });
    return () => {
      live = false;
    };
  }, [allow, range]);

  if (!allow) return e(Denied, { load });

  const stats = overview?.stats || {
    totalUsers: 0,
    activeUsers: 0,
    totalActivities: 0,
    activitiesInRange: 0,
    totalInvites: 0,
    usedInvites: 0,
    pendingInvites: 0,
  };
  const recent = overview?.recentActivities || [];

  return e(
    AdminShell,
    { active: "Dashboard" },
    e(
      "div",
      { className: "admin-page-head" },
      e(
        "div",
        null,
        e("span", { className: "eyebrow" }, "Platform overview"),
        e("h1", { className: "serif" }, "Admin dashboard")
      ),
      e(
        "div",
        { className: "range-tabs" },
        ["7d", "30d", "90d"].map((r) =>
          e(
            "button",
            {
              key: r,
              type: "button",
              className: range === r ? "active" : "",
              onClick: () => setRange(r),
            },
            r
          )
        )
      )
    ),
    err &&
      e(
        "div",
        { className: "empty-card neu-raised", style: { marginBottom: 14 } },
        e("b", null, err)
      ),
    e(
      "div",
      { className: "admin-stats" },
      [
        ["Total users", stats.totalUsers, `${stats.activeUsers} active`, Users],
        ["Feelings sent", stats.totalActivities, `${stats.activitiesInRange} in ${range}`, Heart],
        ["Invites sent", stats.totalInvites, `${stats.pendingInvites} pending`, ArrowUpRight],
        ["Invites joined", stats.usedInvites, "Converted", Wind],
        ["Active rate", stats.totalUsers ? `${Math.round((stats.activeUsers / stats.totalUsers) * 100)}%` : "0%", `Last ${range}`, Activity],
      ].map(([label, val, sub, Icon]) =>
        e(
          "div",
          { key: label, className: "admin-stat neu-raised" },
          e(Icon, { size: 17, className: "admin-stat-icon" }),
          e("span", { className: "eyebrow" }, label),
          e("b", null, fetching && !overview ? "…" : val),
          e("small", null, sub)
        )
      )
    ),
    e(
      "div",
      { className: "charts-grid" },
      e(ActivityChart, { data: overview?.activitySeries }),
      e(EmotionChart, { data: overview?.emotionDistribution }),
      e(InviteFunnel, { data: overview?.inviteFunnel }),
      e(TopEmotions, { data: overview?.emotionDistribution })
    ),
    e(
      "section",
      { className: "admin-recent" },
      e(
        "div",
        { className: "chart-title" },
        e("h2", { className: "serif" }, "Recent feelings"),
        e(
          "a",
          {
            href: "/admin/activities",
            onClick: (ev) => {
              ev.preventDefault();
              go("/admin/activities");
            },
          },
          "View all ",
          e(ArrowUpRight, { size: 13 })
        )
      ),
      recent.length === 0
        ? e("p", { className: "muted small" }, fetching ? "Loading..." : "No activities recorded yet.")
        : recent.map((item) => {
            const idx = EMOTIONS.indexOf(item.emotion);
            return e(
              "div",
              { key: item.id, className: "admin-feed-row" },
              e("span", { className: "admin-emotion-glyph", style: { background: TONES[idx] || TONES[0] } }, e(Heart, { size: 13 })),
              e(
                "span",
                null,
                e("b", null, `${item.sender} → ${item.recipient} · ${item.emotion}`),
                e("small", null, `${item.message} · ${new Date(item.date).toLocaleDateString()}`)
              )
            );
          })
    )
  );
}

function AdminActivities() {
  const { allow, load } = Guard();
  const [search, setSearch] = useState("");
  const [emotion, setEmotion] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sortDir, setSortDir] = useState("desc");
  const [page, setPage] = useState(1);
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    if (!allow) return;
    let live = true;
    setLoading(true);
    setErr("");
    getAdminActivities({ search, emotion, dateFrom, dateTo, sortDir, page, limit: 12 }).then((res) => {
      if (!live) return;
      setLoading(false);
      if (res.error) setErr(res.error.message || "Could not load activities.");
      else {
        setItems(res.data?.items || []);
        setTotal(res.data?.total || 0);
      }
    });
    return () => {
      live = false;
    };
  }, [allow, search, emotion, dateFrom, dateTo, sortDir, page]);

  if (!allow) return e(Denied, { load });

  const totalPages = Math.max(1, Math.ceil(total / 12));

  const exportCsv = () => {
    const header = "Sender,Recipient,Emotion,Message,Date\n";
    const body = items
      .map((r) => {
        const csvCell = (value) => {
          let text = String(value ?? "");
          if (/^[=+\-@]/.test(text)) text = "'" + text;
          return `"${text.replace(/"/g, '""')}"`;
        };
        return [r.sender, r.recipient, r.emotion, r.message, r.date].map(csvCell).join(",");
      })
      .join("\n");
    const blob = new Blob([header + body], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "feeltok-activities.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return e(
    AdminShell,
    { active: "Activities" },
    e(
      "div",
      { className: "admin-page-head" },
      e(
        "div",
        null,
        e("span", { className: "eyebrow" }, "Moderation & log"),
        e("h1", { className: "serif" }, "Activities")
      ),
      e(
        "button",
        { type: "button", className: "btn btn-soft", onClick: exportCsv, disabled: items.length === 0 },
        e(Download, { size: 15 }),
        "Export CSV"
      )
    ),
    e(
      "div",
      { className: "activity-filters" },
      e("input", {
        className: "input",
        placeholder: "Search message...",
        value: search,
        onChange: (ev) => {
          setSearch(ev.target.value);
          setPage(1);
        },
      }),
      e(
        "select",
        {
          className: "input",
          value: emotion,
          onChange: (ev) => {
            setEmotion(ev.target.value);
            setPage(1);
          },
        },
        e("option", { value: "" }, "All emotions"),
        EMOTIONS.map((em) => e("option", { key: em, value: em }, em))
      ),
      e(
        "div",
        { className: "date-filter" },
        e("span", null, "From"),
        e("input", {
          type: "date",
          value: dateFrom,
          onChange: (ev) => {
            setDateFrom(ev.target.value);
            setPage(1);
          },
        })
      ),
      e(
        "div",
        { className: "date-filter" },
        e("span", null, "To"),
        e("input", {
          type: "date",
          value: dateTo,
          onChange: (ev) => {
            setDateTo(ev.target.value);
            setPage(1);
          },
        })
      ),
      e(
        "button",
        {
          type: "button",
          className: "btn btn-soft",
          onClick: () => setSortDir(sortDir === "desc" ? "asc" : "desc"),
        },
        "Date ",
        e(ChevronDown, { size: 14 })
      )
    ),
    err && e("div", { className: "empty-card neu-raised", style: { marginBottom: 12 } }, e("b", null, err)),
    e(
      "div",
      { className: "admin-table-wrap neu-raised" },
      e(
        "table",
        { className: "admin-table" },
        e(
          "thead",
          null,
          e("tr", null, e("th", null, "SENDER"), e("th", null, "RECIPIENT"), e("th", null, "EMOTION"), e("th", null, "MESSAGE"), e("th", null, "DATE"))
        ),
        e(
          "tbody",
          null,
          loading
            ? Array.from({ length: 4 }, (_, i) =>
                e("tr", { key: i }, e("td", { colSpan: 5 }, e("span", { className: "admin-skeleton-row" })))
              )
            : items.length === 0
            ? e("tr", null, e("td", { colSpan: 5, className: "admin-empty" }, "No matching activities found."))
            : items.map((row) => {
                const idx = EMOTIONS.indexOf(row.emotion);
                return e(
                  "tr",
                  { key: row.id, onClick: () => setSelected(row) },
                  e("td", null, row.sender),
                  e("td", null, row.recipient),
                  e(
                    "td",
                    null,
                    e(
                      "span",
                      { className: "emotion-cell" },
                      e("span", { className: "admin-emotion-glyph", style: { background: TONES[idx] || TONES[0] } }, e(Heart, { size: 12 })),
                      row.emotion
                    )
                  ),
                  e("td", { className: "message-cell" }, String(row.message || "").slice(0, 64)),
                  e("td", null, new Date(row.date).toLocaleDateString())
                );
              })
        )
      ),
      e(
        "div",
        { className: "pagination" },
        e("span", null, `Page ${page} of ${totalPages} (${total} total)`),
        e("button", { type: "button", className: "btn btn-soft", disabled: page <= 1, onClick: () => setPage(page - 1) }, "Previous"),
        e("button", { type: "button", className: "btn btn-soft", disabled: page >= totalPages, onClick: () => setPage(page + 1) }, "Next")
      )
    ),
    selected &&
      e(
        Fragment,
        null,
        e("button", { type: "button", className: "drawer-shade", "aria-label": "Close", onClick: () => setSelected(null) }),
        e(
          "aside",
          { className: "activity-drawer glass" },
          e("button", { type: "button", className: "icon-btn drawer-close", onClick: () => setSelected(null) }, "×"),
          e("span", { className: "eyebrow" }, selected.emotion),
          e("h2", { className: "serif" }, `${selected.sender} → ${selected.recipient}`),
          e("div", { className: "drawer-message" }, selected.message),
          e("div", null, e("small", null, "Sent"), e("b", null, new Date(selected.date).toLocaleString()))
        )
      )
  );
}

function AdminUsers() {
  const { allow, load } = Guard();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const limit = 12;

  useEffect(() => {
    if (!allow) return;
    let live = true;
    setLoading(true);
    setErr("");
    getAdminUsers({ search, page, limit }).then((res) => {
      if (!live) return;
      setLoading(false);
      if (res.error) {
        setErr(res.error.message || "Could not load users.");
      } else {
        setItems(res.data?.items || []);
        setTotal(res.data?.total || 0);
      }
    });
    return () => {
      live = false;
    };
  }, [allow, search, page]);

  if (!allow) return e(Denied, { load });

  const totalPages = Math.max(1, Math.ceil(total / limit));
  const formatDate = (value) => value && !Number.isNaN(new Date(value).getTime())
    ? new Date(value).toLocaleDateString()
    : "—";

  return e(
    AdminShell,
    { active: "Users" },
    e(
      "div",
      { className: "admin-page-head" },
      e(
        "div",
        null,
        e("span", { className: "eyebrow" }, "Account directory"),
        e("h1", { className: "serif" }, "Users")
      ),
      e("span", { className: "muted" }, `${total} accounts`)
    ),
    e(
      "div",
      { className: "activity-filters" },
      e("input", {
        className: "input",
        type: "search",
        placeholder: "Search by name or email...",
        "aria-label": "Search users by name or email",
        value: search,
        onChange: (ev) => {
          setSearch(ev.target.value);
          setPage(1);
        },
      })
    ),
    err && e("div", { className: "empty-card neu-raised", style: { marginBottom: 12 } }, e("b", null, err)),
    e(
      "div",
      { className: "admin-table-wrap neu-raised" },
      e(
        "table",
        { className: "admin-table" },
        e(
          "thead",
          null,
          e("tr", null, e("th", null, "NAME"), e("th", null, "EMAIL"), e("th", null, "ROLES"), e("th", null, "JOINED"), e("th", null, "LAST LOGIN"))
        ),
        e(
          "tbody",
          null,
          loading
            ? Array.from({ length: 4 }, (_, i) =>
                e("tr", { key: i }, e("td", { colSpan: 5 }, e("span", { className: "admin-skeleton-row" })))
              )
            : items.length === 0
            ? e("tr", null, e("td", { colSpan: 5, className: "admin-empty" }, "No matching users found."))
            : items.map((user, index) =>
                e(
                  "tr",
                  { key: String(user._id || user.id || user.email || index) },
                  e("td", null, user.name || "Unnamed user"),
                  e("td", null, user.email || "—"),
                  e("td", null, Array.isArray(user.roles) && user.roles.length ? user.roles.join(", ") : "Member"),
                  e("td", null, formatDate(user.createdAt)),
                  e("td", null, formatDate(user.lastLoginAt))
                )
              )
        )
      ),
      e(
        "div",
        { className: "mobile-admin-cards" },
        loading
          ? e("p", { className: "muted" }, "Loading users...")
          : items.map((user, index) =>
              e(
                "article",
                { className: "admin-mobile-row", key: String(user._id || user.id || user.email || index) },
                e("strong", null, user.name || "Unnamed user"),
                e("span", null, user.email || "—"),
                e("small", null, Array.isArray(user.roles) && user.roles.length ? user.roles.join(", ") : "Member"),
                e("small", null, `Joined ${formatDate(user.createdAt)}`)
              )
            )
      ),
      !loading && items.length === 0 && e("p", { className: "mobile-admin-cards admin-empty" }, "No matching users found."),
      e(
        "div",
        { className: "pagination" },
        e("span", null, `Page ${page} of ${totalPages} (${total} total)`),
        e("button", { type: "button", className: "btn btn-soft", disabled: page <= 1, onClick: () => setPage(page - 1) }, "Previous"),
        e("button", { type: "button", className: "btn btn-soft", disabled: page >= totalPages, onClick: () => setPage(page + 1) }, "Next")
      )
    )
  );
}

export { AdminActivities, AdminDashboard, AdminUsers };
