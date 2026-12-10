import React, { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, X } from "lucide-react";
import { acknowledgeActivity, apiErrorMessage, getActivitiesResult, getProfileResult } from "../lib/api.ts";
import { connectFeelSocket } from "../lib/socket.ts";

const h = React.createElement;
const emotions = ["Love", "Gratitude", "Apology", "Appreciation", "Mindfulness", "Thank You"];
const colors = ["#A2646A", "#D6B294", "#F3C4C6", "#C9868D", "#B89A7A", "#E6A4A8"];

function goto(path) {
  history.pushState({}, "", path);
  dispatchEvent(new PopStateEvent("popstate"));
}

function Calendar({ toast }) {
  const [month, setMonth] = useState(() => new Date());
  const [selected, setSelected] = useState(null);
  const [data, setData] = useState({});
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const gridRef = useRef(null);
  const loadRef = useRef(null);
  const y = month.getFullYear();
  const m = month.getMonth();
  const days = new Date(y, m + 1, 0).getDate();
  const offset = (new Date(y, m, 1).getDay() + 6) % 7;

  const load = useCallback(async () => {
    setBusy(true);
    setError("");
    const from = `${y}-${String(m + 1).padStart(2, "0")}-01`;
    const to = `${y}-${String(m + 1).padStart(2, "0")}-${String(days).padStart(2, "0")}`;
    const [profileResult, activityResult] = await Promise.all([getProfileResult(), getActivitiesResult({ limit: 100, from, to })]);
    if (profileResult.error || activityResult.error) {
      setBusy(false);
      setError(apiErrorMessage(profileResult.error ? profileResult : activityResult));
      return;
    }
    const accountId = String(profileResult.data?.user?._id || profileResult.data?.user?.id || "");
    const next = {};
    for (const activity of activityResult.data?.items || []) {
      const date = new Date(activity.createdAt);
      const day = date.getDate();
      if (!next[day]) next[day] = [];
      const sender = String(activity.sender?.id) === accountId;
      next[day].push({ ...activity, kind: sender ? "Sent" : "Received", person: sender ? activity.recipient?.name : activity.sender?.name, time: date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) });
    }
    setData(next);
    setBusy(false);
  }, [days, m, y]);

  useEffect(() => { loadRef.current = load; }, [load]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    const socket = connectFeelSocket();
    if (!socket) return undefined;
    const refresh = () => loadRef.current?.();
    socket.on("activity:new", refresh);
    socket.on("activity:updated", refresh);
    socket.on("activity:deleted", refresh);
    return () => { socket.off("activity:new", refresh); socket.off("activity:updated", refresh); socket.off("activity:deleted", refresh); socket.disconnect(); };
  }, []);

  const cells = [...Array(offset).fill(null), ...Array.from({ length: days }, (_, index) => index + 1)];
  while (cells.length % 7) cells.push(null);
  const total = Object.values(data).flat().length;
  const active = Object.keys(data).length;
  const change = (amount) => { setSelected(null); setMonth(new Date(y, m + amount, 1)); };
  const keydown = (event) => {
    const delta = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 7, ArrowUp: -7 }[event.key];
    if (delta) {
      event.preventDefault();
      const next = Math.max(1, Math.min(days, (selected || 1) + delta));
      setSelected(next);
      requestAnimationFrame(() => gridRef.current?.querySelector("[aria-selected=true]")?.focus());
    }
    if (event.key === "Enter" && selected) setSelected(selected);
  };
  const list = data[selected] || [];
  const acknowledge = async (activity) => {
    const result = await acknowledgeActivity(activity.id);
    if (result.error) return toast?.(apiErrorMessage(result));
    setData((old) => ({ ...old, [selected]: (old[selected] || []).map((row) => row.id === activity.id ? { ...row, acknowledgedAt: result.data?.acknowledgedAt } : row) }));
  };

  const dayPanel = selected === null ? null : h(React.Fragment, null,
    h("button", { className: "calendar-shade", "aria-label": "Close day details", onClick: () => setSelected(null) }),
    h("aside", { className: "day-panel glass" },
      h("div", { className: "between" },
        h("div", null, h("span", { className: "eyebrow" }, "Day details"), h("h2", { className: "serif" }, month.toLocaleDateString(undefined, { month: "long" }), " ", selected)),
        h("button", { className: "icon-btn", "aria-label": "Close details", onClick: () => setSelected(null) }, h(X, { size: 17 }))
      ),
      list.length ? h("div", { className: "day-activities" }, list.map((activity) => h("article", { className: "day-activity", key: activity.id },
        h("div", { className: "day-mood", style: { color: "#753D44", background: `${colors[emotions.indexOf(activity.emotion)] || colors[0]}26` } }, activity.emotion),
        h("div", null,
          h("strong", null, activity.kind, activity.person ? ` · ${activity.person}` : ""),
          h("small", { className: "muted" }, activity.time),
          h("p", null, activity.message),
          activity.kind === "Received" && h("button", { className: "btn btn-soft ack-shortcut", type: "button", disabled: Boolean(activity.acknowledgedAt), onClick: () => acknowledge(activity) }, h(Check, { size: 13 }), activity.acknowledgedAt ? "Acknowledged" : "Acknowledge"),
          h("button", { className: "home-view-activity", type: "button", onClick: () => goto(`/timeline?activityId=${encodeURIComponent(activity.id)}`) }, "View in Timeline")
        )
      ))) : h("p", { className: "muted" }, "No feelings recorded on this day.")
    )
  );

  const calendarBoard = h(
    "section",
    { className: "calendar-board neu-raised " + (busy ? "calendar-loading" : "") },
    h("div", { className: "month-label" }, h("b", { className: "serif" }, month.toLocaleDateString(undefined, { month: "long", year: "numeric" })), h("span", { className: "muted small" }, "One day at a time")),
    h("div", { role: "grid", "aria-label": month.toLocaleDateString(undefined, { month: "long", year: "numeric" }), className: "calendar-grid-days", onKeyDown: keydown },
      h("div", { role: "row", className: "calendar-weekdays" }, ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => h("span", { role: "columnheader", key: day }, day))),
      h("div", { className: "calendar-cells", ref: gridRef }, cells.map((day, index) => {
        if (day === null) return h("span", { role: "gridcell", key: `empty-${index}` });
        return h("button", { type: "button", role: "gridcell", key: day, "aria-selected": selected === day, "aria-label": `${day} ${month.toLocaleDateString(undefined, { month: "long" })}, ${data[day]?.length || 0} activities`, className: "calendar-day " + (selected === day ? "selected " : "") + (day === new Date().getDate() && m === new Date().getMonth() && y === new Date().getFullYear() ? "is-today" : ""), onClick: () => setSelected(day) },
          h("span", null, day),
          data[day] && h("span", { className: "mood-dots", "aria-hidden": "true" }, data[day].slice(0, 3).map((item, dotIndex) => h("i", { key: dotIndex, style: { background: colors[emotions.indexOf(item.emotion)] || colors[0] } })))
        );
      }))
    )
  );

  return h("div", { className: "feature-page calendar-page" },
    h("div", { className: "section-heading calendar-top" }, h("div", null, h("span", { className: "eyebrow" }, "Little moments, gathered"), h("h1", { className: "serif" }, "Happiness calendar")), h("div", { className: "month-controls" }, h("button", { className: "icon-btn", "aria-label": "Previous month", onClick: () => change(-1) }, h(ArrowLeft, { size: 17 })), h("button", { className: "btn btn-soft", onClick: () => { const today = new Date(); setMonth(today); setSelected(today.getDate()); } }, "Today"), h("button", { className: "icon-btn", "aria-label": "Next month", onClick: () => change(1) }, h(ArrowRight, { size: 17 })))),
    error && h("div", { className: "card calendar-error", role: "alert" }, error, h("button", { className: "btn btn-soft", type: "button", onClick: load }, "Retry")),
    h("div", { className: "calendar-summary" }, [["Active days", active], ["Current streak", active ? "—" : "0 days"], ["Most felt", total ? (data[Object.keys(data)[0]]?.[0]?.emotion || "—") : "—"], ["Activities", total]].map(([label, value]) => h("div", { className: "summary-card neu-raised", key: label }, h("span", { className: "eyebrow" }, label), h("b", null, value))),
    calendarBoard,
    h("div", { className: "emotion-legend" }, h("span", { className: "eyebrow" }, "Emotion colors"), emotions.map((emotion, index) => h("span", { key: emotion }, h("i", { style: { background: colors[index] } }), emotion))),
    dayPanel
  ));
}

export default Calendar;
