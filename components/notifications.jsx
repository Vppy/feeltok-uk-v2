import { Fragment, jsxDEV } from "react/jsx-dev-runtime";
import React, { useEffect, useState } from "react";
import { Bell, CheckCheck, ChevronRight, Mail, Settings, UserRound, Wind } from "lucide-react";
import { connectFeelSocket } from "../lib/socket.ts";
const base = [{ id: "n1", type: "activity", title: "Amelia sent you a little love", body: "\u201CThinking of you, always.\u201D", emotion: "Love", avatar: "AR", time: "8 min ago", route: "/timeline", unread: true }, { id: "n2", type: "message", title: "Jonah sent you a message", body: "Thank you for listening, Maya.", emotion: "Gratitude", avatar: "JC", time: "35 min ago", route: "/chat", unread: true }, { id: "n3", type: "acknowledgement", title: "Amelia acknowledged your note", body: "A little care came back your way.", emotion: "Appreciation", avatar: "AR", time: "2 hours ago", route: "/timeline", unread: true }, { id: "n4", type: "invite", title: "Your invite was accepted", body: "A new connection is here.", emotion: "Thank You", avatar: "LM", time: "Yesterday", route: "/invite", unread: false }, { id: "n5", type: "nudge", title: "A gentle reminder to pause", body: "Take one soft breath for yourself.", emotion: "Mindfulness", avatar: "", time: "Yesterday", route: "/mindfulness", unread: false }, { id: "n6", type: "activity", title: "Jonah sent you gratitude", body: "\u201CYou made a hard day easier.\u201D", emotion: "Gratitude", avatar: "JC", time: "Monday", route: "/timeline", unread: false }, { id: "n7", type: "message", title: "Amelia sent a message", body: "I\u2019m here whenever you need.", emotion: "Love", avatar: "AR", time: "Monday", route: "/chat", unread: false }, { id: "n8", type: "acknowledgement", title: "You received a thank you", body: "Your message made a difference.", emotion: "Thank You", avatar: "LM", time: "Last week", route: "/timeline", unread: false }];
const labels = { activity: "Activity received", acknowledgement: "Acknowledged or reciprocated", invite: "Invite accepted", message: "Chat message", nudge: "Daily nudge" }, colors = { "Love": "#A2646A", "Gratitude": "#D6B294", "Apology": "#F3C4C6", "Appreciation": "#C9868D", "Mindfulness": "#B89A7A", "Thank You": "#E6A4A8" };
function nav(p) {
  history.pushState({}, "", p);
  dispatchEvent(new PopStateEvent("popstate"));
}
function Glyph({ emotion }) {
  return /* @__PURE__ */ jsxDEV("span", { className: "notification-glyph", style: { background: colors[emotion] || colors.Love }, children: emotion === "Mindfulness" ? /* @__PURE__ */ jsxDEV(Wind, { size: 15 }, void 0, false, {
    fileName: "<stdin>",
    lineNumber: 2,
    columnNumber: 1952
  }, this) : emotion === "Love" ? "\u2665" : emotion === "Gratitude" ? "\u2726" : emotion === "Apology" ? "\u25CC" : emotion === "Appreciation" ? "\u273F" : "\u2661" }, void 0, false, {
    fileName: "<stdin>",
    lineNumber: 2,
    columnNumber: 1840
  }, this);
}
function read() {
  try {
    return JSON.parse(localStorage.getItem("feel-notifications") || "null") || base;
  } catch {
    return base;
  }
}
function save(items) {
  localStorage.setItem("feel-notifications", JSON.stringify(items));
}
function NotificationBell() {
  const [open, setOpen] = useState(false), [items, setItems] = useState(read), [notice, setNotice] = useState(""), [connected, setConnected] = useState(true);
  const unread = items.filter((n) => n.unread).length;
  useEffect(() => {
    save(items);
  }, [items]);
  useEffect(() => {
    const sync = () => {
      const next = read();
      setItems((old) => JSON.stringify(old) === JSON.stringify(next) ? old : next);
    };
    window.addEventListener("feel-notification-change", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("feel-notification-change", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  useEffect(() => {
    const socket = connectFeelSocket();
    if (!socket) return;
    const arrival = (n) => {
      let item = { id: n.id || String(Date.now()), type: n.type || "activity", title: n.title || "You have a new update", body: n.body || "", emotion: n.emotion || "Love", avatar: n.avatar || "", time: "Just now", route: n.route || "/notifications", unread: true, emailed: !!n.emailed };
      setItems((x) => [item, ...x]);
      setNotice(item.title);
    };
    socket.on("notification:new", arrival);
    socket.on("connect", () => setConnected(true));
    socket.on("disconnect", () => setConnected(false));
    return () => socket.disconnect();
  }, []);
  useEffect(() => {
    if (!notice) return;
    let t = setTimeout(() => setNotice(""), 3e3);
    return () => clearTimeout(t);
  }, [notice]);
  return /* @__PURE__ */ jsxDEV("div", { className: "notify-anchor", children: [
    /* @__PURE__ */ jsxDEV("button", { className: "icon-btn notify-bell " + (unread ? "has-unread" : ""), "aria-label": "Notifications, " + unread + " unread", "aria-expanded": open, onClick: () => setOpen(!open), children: [
      /* @__PURE__ */ jsxDEV(Bell, { size: 18 }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 1450
      }, this),
      unread > 0 && /* @__PURE__ */ jsxDEV("i", { children: unread }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 1478
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 3,
      columnNumber: 1283
    }, this),
    open && /* @__PURE__ */ jsxDEV(Fragment, { children: [
      /* @__PURE__ */ jsxDEV("button", { className: "dropdown-dismiss", "aria-label": "Close notifications", onClick: () => setOpen(false) }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 1512
      }, this),
      /* @__PURE__ */ jsxDEV("section", { className: "notify-dropdown glass", children: [
        /* @__PURE__ */ jsxDEV("div", { className: "between", children: [
          /* @__PURE__ */ jsxDEV("b", { children: "Notifications" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 1680
          }, this),
          /* @__PURE__ */ jsxDEV("button", { className: "text-link", onClick: () => setItems((x) => x.map((n) => ({ ...n, unread: false }))), children: "Mark all read" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 1700
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 1655
        }, this),
        items.slice(0, 8).map((n) => /* @__PURE__ */ jsxDEV("button", { className: "notify-preview " + (n.unread ? "unread" : ""), onClick: () => {
          setItems((x) => x.map((i) => i.id === n.id ? { ...i, unread: false } : i));
          setOpen(false);
          nav(n.route);
        }, children: [
          /* @__PURE__ */ jsxDEV(Glyph, { emotion: n.emotion }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 2015
          }, this),
          /* @__PURE__ */ jsxDEV("span", { children: [
            /* @__PURE__ */ jsxDEV("b", { children: n.title }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 3,
              columnNumber: 2049
            }, this),
            /* @__PURE__ */ jsxDEV("small", { children: n.time }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 3,
              columnNumber: 2065
            }, this)
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 2043
          }, this),
          n.unread && /* @__PURE__ */ jsxDEV("i", {}, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 2106
          }, this)
        ] }, n.id, true, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 1842
        }, this)),
        /* @__PURE__ */ jsxDEV("a", { className: "notify-view", href: "/notifications", onClick: (e) => {
          e.preventDefault();
          setOpen(false);
          nav("/notifications");
        }, children: [
          "View all ",
          /* @__PURE__ */ jsxDEV(ChevronRight, { size: 15 }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 2251
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 2122
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 1612
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 3,
      columnNumber: 1510
    }, this),
    notice && /* @__PURE__ */ jsxDEV("div", { className: "live-notice", role: "status", children: notice }, void 0, false, {
      fileName: "<stdin>",
      lineNumber: 3,
      columnNumber: 2303
    }, this),
    !connected && /* @__PURE__ */ jsxDEV("span", { className: "socket-status", children: "Reconnecting\u2026" }, void 0, false, {
      fileName: "<stdin>",
      lineNumber: 3,
      columnNumber: 2374
    }, this)
  ] }, void 0, true, {
    fileName: "<stdin>",
    lineNumber: 3,
    columnNumber: 1252
  }, this);
}
function Notifications() {
  const [items, setItems] = useState(read), [filter, setFilter] = useState("All"), [type, setType] = useState("All"), [loading, setLoading] = useState(true);
  useEffect(() => {
    let t = setTimeout(() => setLoading(false), 240);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    save(items);
  }, [items]);
  let prefs = { inApp: true, email: false, dailyNudge: true };
  try {
    prefs = { ...prefs, ...JSON.parse(localStorage.getItem("feel-preferences") || "{}") };
  } catch {
  }
  let filtered = items.filter((n) => (filter !== "Unread" || n.unread) && (type === "All" || n.type === type) && (prefs.dailyNudge || n.type !== "nudge"));
  let today = filtered.filter((n) => ["n1", "n2", "n3"].includes(n.id)), earlier = filtered.filter((n) => !["n1", "n2", "n3"].includes(n.id));
  return /* @__PURE__ */ jsxDEV("div", { className: "feature-page notifications-page", children: [
    /* @__PURE__ */ jsxDEV("div", { className: "section-heading", children: [
      /* @__PURE__ */ jsxDEV("div", { children: [
        /* @__PURE__ */ jsxDEV("span", { className: "eyebrow", children: "Your little corner" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 4,
          columnNumber: 794
        }, this),
        /* @__PURE__ */ jsxDEV("h1", { className: "serif", children: "Notifications" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 4,
          columnNumber: 845
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 4,
        columnNumber: 789
      }, this),
      /* @__PURE__ */ jsxDEV("button", { className: "btn btn-soft", onClick: () => {
        setItems((x) => x.map((n) => ({ ...n, unread: false })));
        setTimeout(() => window.dispatchEvent(new Event("feel-notification-change")), 30);
      }, children: [
        /* @__PURE__ */ jsxDEV(CheckCheck, { size: 16 }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 4,
          columnNumber: 1064
        }, this),
        " Mark all read"
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 4,
        columnNumber: 891
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 4,
      columnNumber: 756
    }, this),
    /* @__PURE__ */ jsxDEV("div", { className: "notification-filters", children: [
      /* @__PURE__ */ jsxDEV("div", { className: "filter-row", children: ["All", "Unread"].map((x) => /* @__PURE__ */ jsxDEV("button", { className: "filter-btn " + (filter === x ? "active" : ""), onClick: () => setFilter(x), children: x }, x, false, {
        fileName: "<stdin>",
        lineNumber: 4,
        columnNumber: 1207
      }, this)) }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 4,
        columnNumber: 1154
      }, this),
      /* @__PURE__ */ jsxDEV("select", { className: "input type-filter", value: type, onChange: (e) => setType(e.target.value), "aria-label": "Filter by notification type", children: [
        /* @__PURE__ */ jsxDEV("option", { children: "All" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 4,
          columnNumber: 1451
        }, this),
        Object.entries(labels).map(([key, name]) => /* @__PURE__ */ jsxDEV("option", { value: key, children: name }, key, false, {
          fileName: "<stdin>",
          lineNumber: 4,
          columnNumber: 1513
        }, this))
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 4,
        columnNumber: 1321
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 4,
      columnNumber: 1116
    }, this),
    !prefs.inApp && /* @__PURE__ */ jsxDEV("div", { className: "preference-note", children: [
      /* @__PURE__ */ jsxDEV(Settings, { size: 15 }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 4,
        columnNumber: 1623
      }, this),
      " In-app notifications are turned off in your preferences."
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 4,
      columnNumber: 1590
    }, this),
    loading ? /* @__PURE__ */ jsxDEV("div", { className: "notify-skeletons", children: [0, 1, 2, 3].map((i) => /* @__PURE__ */ jsxDEV("div", { className: "notify-skeleton neu-raised" }, i, false, {
      fileName: "<stdin>",
      lineNumber: 4,
      columnNumber: 1769
    }, this)) }, void 0, false, {
      fileName: "<stdin>",
      lineNumber: 4,
      columnNumber: 1717
    }, this) : filtered.length === 0 ? /* @__PURE__ */ jsxDEV("div", { className: "notify-empty neu-raised", children: [
      /* @__PURE__ */ jsxDEV("div", { className: "empty-icon", children: /* @__PURE__ */ jsxDEV(Bell, {}, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 4,
        columnNumber: 1920
      }, this) }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 4,
        columnNumber: 1892
      }, this),
      /* @__PURE__ */ jsxDEV("h2", { className: "serif", children: "All quiet here." }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 4,
        columnNumber: 1933
      }, this),
      /* @__PURE__ */ jsxDEV("p", { className: "muted", children: "When someone reaches out, you\u2019ll find it here." }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 4,
        columnNumber: 1975
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 4,
      columnNumber: 1851
    }, this) : /* @__PURE__ */ jsxDEV("div", { className: "notification-list", children: [["Today", today], ["Earlier", earlier]].map(([group, list]) => list.length > 0 && /* @__PURE__ */ jsxDEV("section", { children: [
      /* @__PURE__ */ jsxDEV("div", { className: "notification-group", children: group }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 4,
        columnNumber: 2183
      }, this),
      list.map((n) => /* @__PURE__ */ jsxDEV("button", { className: "notification-row neu-raised " + (n.unread ? "unread" : ""), onClick: () => {
        setItems((x) => x.map((i) => i.id === n.id ? { ...i, unread: false } : i));
        setTimeout(() => window.dispatchEvent(new Event("feel-notification-change")), 30);
        nav(n.route);
      }, children: [
        /* @__PURE__ */ jsxDEV("span", { className: "notify-avatar", children: n.avatar || /* @__PURE__ */ jsxDEV(UserRound, { size: 18 }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 4,
          columnNumber: 2538
        }, this) }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 4,
          columnNumber: 2495
        }, this),
        /* @__PURE__ */ jsxDEV(Glyph, { emotion: n.emotion }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 4,
          columnNumber: 2568
        }, this),
        /* @__PURE__ */ jsxDEV("span", { className: "notification-copy", children: [
          /* @__PURE__ */ jsxDEV("b", { children: n.title }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 4,
            columnNumber: 2632
          }, this),
          /* @__PURE__ */ jsxDEV("span", { children: n.body }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 4,
            columnNumber: 2648
          }, this),
          /* @__PURE__ */ jsxDEV("small", { children: [
            n.time,
            " ",
            n.emailed && /* @__PURE__ */ jsxDEV("em", { children: [
              /* @__PURE__ */ jsxDEV(Mail, { size: 12 }, void 0, false, {
                fileName: "<stdin>",
                lineNumber: 4,
                columnNumber: 2701
              }, this),
              " Also sent by email"
            ] }, void 0, true, {
              fileName: "<stdin>",
              lineNumber: 4,
              columnNumber: 2697
            }, this)
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 4,
            columnNumber: 2669
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 4,
          columnNumber: 2596
        }, this),
        n.unread && /* @__PURE__ */ jsxDEV("i", { className: "unread-dot" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 4,
          columnNumber: 2769
        }, this)
      ] }, n.id, true, {
        fileName: "<stdin>",
        lineNumber: 4,
        columnNumber: 2245
      }, this))
    ] }, group, true, {
      fileName: "<stdin>",
      lineNumber: 4,
      columnNumber: 2162
    }, this)) }, void 0, false, {
      fileName: "<stdin>",
      lineNumber: 4,
      columnNumber: 2053
    }, this)
  ] }, void 0, true, {
    fileName: "<stdin>",
    lineNumber: 4,
    columnNumber: 707
  }, this);
}
export {
  NotificationBell,
  Notifications as default
};
