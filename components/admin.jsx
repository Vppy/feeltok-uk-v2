import { Fragment, jsxDEV } from "react/jsx-dev-runtime";
import React, { useEffect, useMemo, useState } from "react";
import { Activity, ArrowUpRight, BarChart3, ChevronDown, Download, Heart, Shield, Users, Wind } from "lucide-react";
import { getUser } from "../lib/api.ts";
import { ActivityChart, EmotionChart, InviteFunnel, TopEmotions } from "./charts/Charts.jsx";
const emotionList = ["Love", "Gratitude", "Apology", "Appreciation", "Mindfulness", "Thank You"], tones = ["#A2646A", "#D6B294", "#F3C4C6", "#C9868D", "#B89A7A", "#E6A4A8"];
const rows = [{ id: "a1", sender: "Amelia Rose", recipient: "Maya Chen", emotion: "Love", message: "Thinking of you, always. I\u2019m so glad we found our way back to each other.", date: "2025-05-19T10:15:00Z" }, { id: "a2", sender: "Maya Chen", recipient: "Jonah Chen", emotion: "Gratitude", message: "Thank you for making the long drive feel like no time at all.", date: "2025-05-19T09:30:00Z" }, { id: "a3", sender: "Jonah Chen", recipient: "Maya Chen", emotion: "Appreciation", message: "You make even the ordinary days feel a little brighter.", date: "2025-05-18T18:10:00Z" }, { id: "a4", sender: "Maya Chen", recipient: "Amelia Rose", emotion: "Mindfulness", message: "A gentle reminder to take a breath. You don\u2019t have to do it all today.", date: "2025-05-18T11:45:00Z" }, { id: "a5", sender: "Amelia Rose", recipient: "Maya Chen", emotion: "Apology", message: "I\u2019m sorry I disappeared when things got hard. I\u2019m here now.", date: "2025-05-17T12:00:00Z" }, { id: "a6", sender: "Maya Chen", recipient: "Jonah Chen", emotion: "Thank You", message: "You made today feel a little brighter. Thank you for being there.", date: "2025-05-16T09:15:00Z" }];
function go(p) {
  history.pushState({}, "", p);
  dispatchEvent(new PopStateEvent("popstate"));
}
function Guard() {
  const [allow, setAllow] = useState(false), [load, setLoad] = useState(true);
  useEffect(() => {
    let live = true;
    getUser().then((u) => {
      if (live) {
        setAllow((u.roles || []).includes("superadmin"));
        setLoad(false);
      }
    }).catch(() => setLoad(false));
    return () => {
      live = false;
    };
  }, []);
  return { allow, load };
}
function AdminShell({ active, children }) {
  return /* @__PURE__ */ jsxDEV("div", { className: "admin-shell", children: [
    /* @__PURE__ */ jsxDEV("aside", { className: "admin-sidebar", children: [
      /* @__PURE__ */ jsxDEV("a", { className: "admin-brand", href: "/admin", onClick: (e) => {
        e.preventDefault();
        go("/admin");
      }, children: [
        /* @__PURE__ */ jsxDEV("span", { children: "f" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 197
        }, this),
        " FeelTok ",
        /* @__PURE__ */ jsxDEV("small", { children: "ADMIN" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 220
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 109
      }, this),
      /* @__PURE__ */ jsxDEV("div", { className: "admin-label", children: "Workspace" }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 244
      }, this),
      /* @__PURE__ */ jsxDEV("a", { className: "admin-nav " + (active === "Dashboard" ? "active" : ""), href: "/admin", onClick: (e) => {
        e.preventDefault();
        go("/admin");
      }, children: [
        /* @__PURE__ */ jsxDEV(BarChart3, { size: 17 }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 412
        }, this),
        "Dashboard"
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 288
      }, this),
      /* @__PURE__ */ jsxDEV("a", { className: "admin-nav " + (active === "Activities" ? "active" : ""), href: "/admin/activities", onClick: (e) => {
        e.preventDefault();
        go("/admin/activities");
      }, children: [
        /* @__PURE__ */ jsxDEV(Activity, { size: 17 }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 594
        }, this),
        "Activities"
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 447
      }, this),
      /* @__PURE__ */ jsxDEV("div", { className: "admin-label", children: "Manage" }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 629
      }, this),
      /* @__PURE__ */ jsxDEV("span", { className: "admin-nav disabled", children: [
        /* @__PURE__ */ jsxDEV(Users, { size: 17 }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 707
        }, this),
        "Users ",
        /* @__PURE__ */ jsxDEV("small", { children: "Soon" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 731
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 670
      }, this),
      /* @__PURE__ */ jsxDEV("span", { className: "admin-nav disabled", children: [
        "Settings ",
        /* @__PURE__ */ jsxDEV("small", { children: "Soon" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 803
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 757
      }, this),
      /* @__PURE__ */ jsxDEV("div", { className: "admin-side-bottom", children: [
        /* @__PURE__ */ jsxDEV("a", { href: "/dashboard", onClick: (e) => {
          e.preventDefault();
          go("/dashboard");
        }, children: "\u2190 Back to FeelTok" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 864
        }, this),
        /* @__PURE__ */ jsxDEV("div", { className: "admin-user", children: [
          /* @__PURE__ */ jsxDEV("span", { children: "MC" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 985
          }, this),
          /* @__PURE__ */ jsxDEV("div", { children: [
            /* @__PURE__ */ jsxDEV("b", { children: "Admin" }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 3,
              columnNumber: 1005
            }, this),
            /* @__PURE__ */ jsxDEV("small", { children: "Superadmin" }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 3,
              columnNumber: 1017
            }, this)
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 1e3
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 957
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 829
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 3,
      columnNumber: 76
    }, this),
    /* @__PURE__ */ jsxDEV("main", { className: "admin-content", children }, void 0, false, {
      fileName: "<stdin>",
      lineNumber: 3,
      columnNumber: 1068
    }, this)
  ] }, void 0, true, {
    fileName: "<stdin>",
    lineNumber: 3,
    columnNumber: 47
  }, this);
}
function Access({ loading }) {
  return /* @__PURE__ */ jsxDEV("div", { className: "admin-denied", children: loading ? /* @__PURE__ */ jsxDEV(Fragment, { children: [
    /* @__PURE__ */ jsxDEV("div", { className: "denied-skeleton" }, void 0, false, {
      fileName: "<stdin>",
      lineNumber: 4,
      columnNumber: 76
    }, this),
    /* @__PURE__ */ jsxDEV("div", { className: "denied-skeleton" }, void 0, false, {
      fileName: "<stdin>",
      lineNumber: 4,
      columnNumber: 110
    }, this)
  ] }, void 0, true, {
    fileName: "<stdin>",
    lineNumber: 4,
    columnNumber: 74
  }, this) : /* @__PURE__ */ jsxDEV(Fragment, { children: [
    /* @__PURE__ */ jsxDEV("div", { className: "denied-icon", children: /* @__PURE__ */ jsxDEV(Shield, {}, void 0, false, {
      fileName: "<stdin>",
      lineNumber: 4,
      columnNumber: 179
    }, this) }, void 0, false, {
      fileName: "<stdin>",
      lineNumber: 4,
      columnNumber: 150
    }, this),
    /* @__PURE__ */ jsxDEV("span", { className: "eyebrow", children: "Access restricted" }, void 0, false, {
      fileName: "<stdin>",
      lineNumber: 4,
      columnNumber: 194
    }, this),
    /* @__PURE__ */ jsxDEV("h1", { className: "serif", children: "403 \xB7 Admin only" }, void 0, false, {
      fileName: "<stdin>",
      lineNumber: 4,
      columnNumber: 244
    }, this),
    /* @__PURE__ */ jsxDEV("p", { children: "This area is reserved for FeelTok superadmins." }, void 0, false, {
      fileName: "<stdin>",
      lineNumber: 4,
      columnNumber: 287
    }, this),
    /* @__PURE__ */ jsxDEV("button", { className: "btn btn-primary", onClick: () => go("/dashboard"), children: "Return to your space" }, void 0, false, {
      fileName: "<stdin>",
      lineNumber: 4,
      columnNumber: 340
    }, this)
  ] }, void 0, true, {
    fileName: "<stdin>",
    lineNumber: 4,
    columnNumber: 148
  }, this) }, void 0, false, {
    fileName: "<stdin>",
    lineNumber: 4,
    columnNumber: 35
  }, this);
}
function IconGlyph({ name }) {
  let i = Math.max(0, emotionList.indexOf(name));
  return /* @__PURE__ */ jsxDEV("span", { className: "admin-emotion-glyph", style: { background: tones[i] }, children: ["\u2665", "\u2726", "\u25CC", "\u273F", "\u2727", "\u2661"][i] }, void 0, false, {
    fileName: "<stdin>",
    lineNumber: 5,
    columnNumber: 79
  }, this);
}
function Layout({ active, children }) {
  const { allow, load } = Guard();
  if (!allow) return /* @__PURE__ */ jsxDEV(Access, { loading: load }, void 0, false, {
    fileName: "<stdin>",
    lineNumber: 6,
    columnNumber: 79
  }, this);
  return /* @__PURE__ */ jsxDEV(AdminShell, { active, children }, void 0, false, {
    fileName: "<stdin>",
    lineNumber: 6,
    columnNumber: 111
  }, this);
}
function Stat({ label, value, icon: Icon, sub }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    let v = 0, id = setInterval(() => {
      v += Math.max(1, Math.ceil(value / 25));
      if (v >= value) {
        v = value;
        clearInterval(id);
      }
      setN(v);
    }, 24);
    return () => clearInterval(id);
  }, [value]);
  return /* @__PURE__ */ jsxDEV("div", { className: "admin-stat neu-raised", children: [
    /* @__PURE__ */ jsxDEV("span", { className: "admin-stat-icon", children: /* @__PURE__ */ jsxDEV(Icon, { size: 18 }, void 0, false, {
      fileName: "<stdin>",
      lineNumber: 7,
      columnNumber: 318
    }, this) }, void 0, false, {
      fileName: "<stdin>",
      lineNumber: 7,
      columnNumber: 284
    }, this),
    /* @__PURE__ */ jsxDEV("span", { className: "eyebrow", children: label }, void 0, false, {
      fileName: "<stdin>",
      lineNumber: 7,
      columnNumber: 342
    }, this),
    /* @__PURE__ */ jsxDEV("b", { children: n.toLocaleString() }, void 0, false, {
      fileName: "<stdin>",
      lineNumber: 7,
      columnNumber: 382
    }, this),
    /* @__PURE__ */ jsxDEV("small", { children: sub }, void 0, false, {
      fileName: "<stdin>",
      lineNumber: 7,
      columnNumber: 409
    }, this)
  ] }, void 0, true, {
    fileName: "<stdin>",
    lineNumber: 7,
    columnNumber: 245
  }, this);
}
function ChartCard({ title, children, summary, wide }) {
  return /* @__PURE__ */ jsxDEV("section", { className: "chart-card neu-raised " + (wide ? "wide" : ""), children: [
    /* @__PURE__ */ jsxDEV("div", { className: "chart-title", children: [
      /* @__PURE__ */ jsxDEV("div", { children: [
        /* @__PURE__ */ jsxDEV("span", { className: "eyebrow", children: "Insights" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 8,
          columnNumber: 155
        }, this),
        /* @__PURE__ */ jsxDEV("h2", { className: "serif", children: title }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 8,
          columnNumber: 196
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 8,
        columnNumber: 150
      }, this),
      /* @__PURE__ */ jsxDEV(ArrowUpRight, { size: 18 }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 8,
        columnNumber: 236
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 8,
      columnNumber: 121
    }, this),
    children,
    /* @__PURE__ */ jsxDEV("p", { className: "chart-summary", children: summary }, void 0, false, {
      fileName: "<stdin>",
      lineNumber: 8,
      columnNumber: 277
    }, this)
  ] }, void 0, true, {
    fileName: "<stdin>",
    lineNumber: 8,
    columnNumber: 58
  }, this);
}
function AdminDashboard() {
  const [range, setRange] = useState("30 days");
  return /* @__PURE__ */ jsxDEV(Layout, { active: "Dashboard", children: [
    /* @__PURE__ */ jsxDEV("header", { className: "admin-page-head", children: [
      /* @__PURE__ */ jsxDEV("div", { children: [
        /* @__PURE__ */ jsxDEV("span", { className: "eyebrow", children: "FeelTok operations" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 9,
          columnNumber: 151
        }, this),
        /* @__PURE__ */ jsxDEV("h1", { className: "serif", children: "Overview" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 9,
          columnNumber: 202
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 9,
        columnNumber: 146
      }, this),
      /* @__PURE__ */ jsxDEV("div", { className: "range-tabs", children: ["7 days", "30 days", "90 days"].map((x) => /* @__PURE__ */ jsxDEV("button", { className: range === x ? "active" : "", onClick: () => setRange(x), children: x }, x, false, {
        fileName: "<stdin>",
        lineNumber: 9,
        columnNumber: 310
      }, this)) }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 9,
        columnNumber: 243
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 9,
      columnNumber: 110
    }, this),
    /* @__PURE__ */ jsxDEV("div", { className: "admin-stats", children: [["Total users", 2846, Users, "+12% this month"], ["Active this week", 1142, Activity, "40% of members"], ["Invites sent / used", 936, ArrowUpRight, "684 used \xB7 73%"], ["Total activities", 24819, Heart, "+18% this month"], ["Mindfulness sessions", 3264, Wind, "+9% this month"]].map(([label, value, Icon, sub]) => /* @__PURE__ */ jsxDEV(Stat, { label, value, icon: Icon, sub }, label, false, {
      fileName: "<stdin>",
      lineNumber: 9,
      columnNumber: 735
    }, this)) }, void 0, false, {
      fileName: "<stdin>",
      lineNumber: 9,
      columnNumber: 415
    }, this),
    /* @__PURE__ */ jsxDEV("div", { className: "charts-grid", children: [
      /* @__PURE__ */ jsxDEV(ChartCard, { title: "Activities over time", wide: true, summary: "Daily activities have trended upward during the selected period.", children: [
        /* @__PURE__ */ jsxDEV(ActivityChart, { range }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 9,
          columnNumber: 961
        }, this),
        /* @__PURE__ */ jsxDEV("div", { className: "axis-labels", children: [
          /* @__PURE__ */ jsxDEV("span", { children: "Beginning" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 9,
            columnNumber: 1020
          }, this),
          /* @__PURE__ */ jsxDEV("span", { children: "Today" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 9,
            columnNumber: 1042
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 9,
          columnNumber: 991
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 9,
        columnNumber: 841
      }, this),
      /* @__PURE__ */ jsxDEV(ChartCard, { title: "Emotion distribution", summary: "Gratitude and Love make up just over half of shared moments.", children: /* @__PURE__ */ jsxDEV(EmotionChart, {}, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 9,
        columnNumber: 1189
      }, this) }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 9,
        columnNumber: 1078
      }, this),
      /* @__PURE__ */ jsxDEV(ChartCard, { title: "Top emotions", summary: "Gratitude is the most frequently shared emotion.", children: /* @__PURE__ */ jsxDEV(TopEmotions, {}, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 9,
        columnNumber: 1307
      }, this) }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 9,
        columnNumber: 1216
      }, this),
      /* @__PURE__ */ jsxDEV(ChartCard, { title: "Invite conversion", summary: "73% of sent invites have been accepted.", children: /* @__PURE__ */ jsxDEV(InviteFunnel, {}, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 9,
        columnNumber: 1420
      }, this) }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 9,
        columnNumber: 1333
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 9,
      columnNumber: 812
    }, this),
    /* @__PURE__ */ jsxDEV("section", { className: "admin-recent", children: [
      /* @__PURE__ */ jsxDEV("div", { className: "chart-title", children: [
        /* @__PURE__ */ jsxDEV("div", { children: [
          /* @__PURE__ */ jsxDEV("span", { className: "eyebrow", children: "Latest" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 9,
            columnNumber: 1521
          }, this),
          /* @__PURE__ */ jsxDEV("h2", { className: "serif", children: "Recent activity" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 9,
            columnNumber: 1560
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 9,
          columnNumber: 1516
        }, this),
        /* @__PURE__ */ jsxDEV("a", { href: "/admin/activities", onClick: (e) => {
          e.preventDefault();
          go("/admin/activities");
        }, children: [
          "View all activities ",
          /* @__PURE__ */ jsxDEV(ArrowUpRight, { size: 15 }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 9,
            columnNumber: 1714
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 9,
          columnNumber: 1608
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 9,
        columnNumber: 1487
      }, this),
      rows.slice(0, 4).map((r) => /* @__PURE__ */ jsxDEV("div", { className: "admin-feed-row", children: [
        /* @__PURE__ */ jsxDEV(IconGlyph, { name: r.emotion }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 9,
          columnNumber: 1816
        }, this),
        /* @__PURE__ */ jsxDEV("span", { children: [
          /* @__PURE__ */ jsxDEV("b", { children: r.sender }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 9,
            columnNumber: 1851
          }, this),
          " sent ",
          r.emotion,
          " to ",
          /* @__PURE__ */ jsxDEV("b", { children: r.recipient }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 9,
            columnNumber: 1889
          }, this),
          /* @__PURE__ */ jsxDEV("small", { children: new Date(r.date).toLocaleString() }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 9,
            columnNumber: 1909
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 9,
          columnNumber: 1845
        }, this)
      ] }, r.id, true, {
        fileName: "<stdin>",
        lineNumber: 9,
        columnNumber: 1773
      }, this))
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 9,
      columnNumber: 1453
    }, this)
  ] }, void 0, true, {
    fileName: "<stdin>",
    lineNumber: 9,
    columnNumber: 83
  }, this);
}
function AdminActivities() {
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let t = setTimeout(() => setLoading(false), 250);
    return () => clearTimeout(t);
  }, []);
  const [q, setQ] = useState(""), [emotion, setEmotion] = useState("All"), [user, setUser] = useState("All"), [sort, setSort] = useState("newest"), [from, setFrom] = useState(""), [to, setTo] = useState(""), [page, setPage] = useState(0), [detail, setDetail] = useState(null), [expanded, setExpanded] = useState(null);
  const filtered = useMemo(() => rows.filter((r) => (emotion === "All" || r.emotion === emotion) && (user === "All" || r.sender === user || r.recipient === user) && (!q || (r.sender + " " + r.recipient + " " + r.message).toLowerCase().includes(q.toLowerCase())) && (!from || r.date.slice(0, 10) >= from) && (!to || r.date.slice(0, 10) <= to)).sort((a, b) => sort === "newest" ? new Date(b.date) - new Date(a.date) : new Date(a.date) - new Date(b.date)), [q, emotion, user, sort, from, to]);
  const pageRows = filtered.slice(page * 5, page * 5 + 5);
  const csv = () => {
    let data = [["Sender", "Recipient", "Emotion", "Message", "Timestamp"], ...filtered.map((r) => [r.sender, r.recipient, r.emotion, r.message, r.date])].map((r) => r.map((v) => '"' + String(v).replaceAll('"', '""') + '"').join(",")).join(String.fromCharCode(10));
    let a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([data], { type: "text/csv" }));
    a.download = "feeltok-activities.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  };
  return /* @__PURE__ */ jsxDEV(Layout, { active: "Activities", children: [
    /* @__PURE__ */ jsxDEV("header", { className: "admin-page-head", children: [
      /* @__PURE__ */ jsxDEV("div", { children: [
        /* @__PURE__ */ jsxDEV("span", { className: "eyebrow", children: "Platform data" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 10,
          columnNumber: 1406
        }, this),
        /* @__PURE__ */ jsxDEV("h1", { className: "serif", children: "All activities" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 10,
          columnNumber: 1452
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 10,
        columnNumber: 1401
      }, this),
      /* @__PURE__ */ jsxDEV("button", { className: "btn btn-primary", onClick: csv, children: [
        /* @__PURE__ */ jsxDEV(Download, { size: 16 }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 10,
          columnNumber: 1549
        }, this),
        " Export CSV"
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 10,
        columnNumber: 1499
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 10,
      columnNumber: 1365
    }, this),
    /* @__PURE__ */ jsxDEV("div", { className: "activity-filters", children: [
      /* @__PURE__ */ jsxDEV("input", { className: "input", placeholder: "Search people or messages", "aria-label": "Search activities", value: q, onChange: (e) => {
        setQ(e.target.value);
        setPage(0);
      } }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 10,
        columnNumber: 1633
      }, this),
      /* @__PURE__ */ jsxDEV("select", { className: "input", value: emotion, "aria-label": "Filter emotion", onChange: (e) => setEmotion(e.target.value), children: [
        /* @__PURE__ */ jsxDEV("option", { children: "All" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 10,
          columnNumber: 1899
        }, this),
        emotionList.map((e) => /* @__PURE__ */ jsxDEV("option", { children: e }, e, false, {
          fileName: "<stdin>",
          lineNumber: 10,
          columnNumber: 1939
        }, this))
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 10,
        columnNumber: 1788
      }, this),
      /* @__PURE__ */ jsxDEV("select", { className: "input", value: user, "aria-label": "Filter by user", onChange: (e) => setUser(e.target.value), children: [
        /* @__PURE__ */ jsxDEV("option", { children: "All" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 10,
          columnNumber: 2083
        }, this),
        [...new Set(rows.flatMap((r) => [r.sender, r.recipient]))].map((u) => /* @__PURE__ */ jsxDEV("option", { children: u }, u, false, {
          fileName: "<stdin>",
          lineNumber: 10,
          columnNumber: 2165
        }, this))
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 10,
        columnNumber: 1978
      }, this),
      /* @__PURE__ */ jsxDEV("label", { className: "date-filter", children: [
        "From",
        /* @__PURE__ */ jsxDEV("input", { type: "date", value: from, onChange: (e) => setFrom(e.target.value) }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 10,
          columnNumber: 2239
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 10,
        columnNumber: 2204
      }, this),
      /* @__PURE__ */ jsxDEV("label", { className: "date-filter", children: [
        "To",
        /* @__PURE__ */ jsxDEV("input", { type: "date", value: to, onChange: (e) => setTo(e.target.value) }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 10,
          columnNumber: 2351
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 10,
        columnNumber: 2318
      }, this),
      /* @__PURE__ */ jsxDEV("select", { className: "input", value: sort, "aria-label": "Sort timestamp", onChange: (e) => setSort(e.target.value), children: [
        /* @__PURE__ */ jsxDEV("option", { value: "newest", children: "Newest" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 10,
          columnNumber: 2531
        }, this),
        /* @__PURE__ */ jsxDEV("option", { value: "oldest", children: "Oldest" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 10,
          columnNumber: 2569
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 10,
        columnNumber: 2426
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 10,
      columnNumber: 1599
    }, this),
    /* @__PURE__ */ jsxDEV("section", { className: "admin-table-wrap neu-raised", children: [
      /* @__PURE__ */ jsxDEV("table", { className: "admin-table", children: [
        /* @__PURE__ */ jsxDEV("thead", { children: /* @__PURE__ */ jsxDEV("tr", { children: [
          /* @__PURE__ */ jsxDEV("th", { children: "Sender" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 10,
            columnNumber: 2713
          }, this),
          /* @__PURE__ */ jsxDEV("th", { children: "Recipient" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 10,
            columnNumber: 2728
          }, this),
          /* @__PURE__ */ jsxDEV("th", { children: "Emotion" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 10,
            columnNumber: 2746
          }, this),
          /* @__PURE__ */ jsxDEV("th", { children: "Message" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 10,
            columnNumber: 2762
          }, this),
          /* @__PURE__ */ jsxDEV("th", { children: /* @__PURE__ */ jsxDEV("button", { className: "sort-btn", onClick: () => setSort(sort === "newest" ? "oldest" : "newest"), children: [
            "Timestamp ",
            /* @__PURE__ */ jsxDEV(ChevronDown, { size: 13 }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 10,
              columnNumber: 2878
            }, this)
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 10,
            columnNumber: 2782
          }, this) }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 10,
            columnNumber: 2778
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 10,
          columnNumber: 2709
        }, this) }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 10,
          columnNumber: 2702
        }, this),
        /* @__PURE__ */ jsxDEV("tbody", { children: loading ? Array.from({ length: 5 }, (_, i) => /* @__PURE__ */ jsxDEV("tr", { children: /* @__PURE__ */ jsxDEV("td", { colSpan: "5", children: /* @__PURE__ */ jsxDEV("span", { className: "admin-skeleton-row" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 10,
          columnNumber: 3013
        }, this) }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 10,
          columnNumber: 2997
        }, this) }, "skeleton" + i, false, {
          fileName: "<stdin>",
          lineNumber: 10,
          columnNumber: 2974
        }, this)) : pageRows.map((r) => /* @__PURE__ */ jsxDEV("tr", { onClick: () => setDetail(r), children: [
          /* @__PURE__ */ jsxDEV("td", { children: r.sender }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 10,
            columnNumber: 3121
          }, this),
          /* @__PURE__ */ jsxDEV("td", { children: r.recipient }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 10,
            columnNumber: 3140
          }, this),
          /* @__PURE__ */ jsxDEV("td", { children: /* @__PURE__ */ jsxDEV("span", { className: "emotion-cell", children: [
            /* @__PURE__ */ jsxDEV(IconGlyph, { name: r.emotion }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 10,
              columnNumber: 3197
            }, this),
            r.emotion
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 10,
            columnNumber: 3166
          }, this) }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 10,
            columnNumber: 3162
          }, this),
          /* @__PURE__ */ jsxDEV("td", { className: "message-cell", onClick: (e) => e.stopPropagation(), children: /* @__PURE__ */ jsxDEV("button", { onClick: () => setExpanded(expanded === r.id ? null : r.id), children: expanded === r.id ? r.message : r.message.slice(0, 42) + (r.message.length > 42 ? "\u2026" : "") }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 10,
            columnNumber: 3311
          }, this) }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 10,
            columnNumber: 3249
          }, this),
          /* @__PURE__ */ jsxDEV("td", { children: new Date(r.date).toLocaleString() }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 10,
            columnNumber: 3464
          }, this)
        ] }, r.id, true, {
          fileName: "<stdin>",
          lineNumber: 10,
          columnNumber: 3079
        }, this)) }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 10,
          columnNumber: 2929
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 10,
        columnNumber: 2671
      }, this),
      filtered.length === 0 && /* @__PURE__ */ jsxDEV("div", { className: "admin-empty", children: "No activities match those filters." }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 10,
        columnNumber: 3553
      }, this),
      /* @__PURE__ */ jsxDEV("div", { className: "mobile-admin-cards", children: pageRows.map((r) => /* @__PURE__ */ jsxDEV("button", { className: "admin-mobile-row", onClick: () => setDetail(r), children: [
        /* @__PURE__ */ jsxDEV("span", { className: "emotion-cell", children: [
          /* @__PURE__ */ jsxDEV(IconGlyph, { name: r.emotion }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 10,
            columnNumber: 3782
          }, this),
          r.emotion
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 10,
          columnNumber: 3751
        }, this),
        /* @__PURE__ */ jsxDEV("b", { children: [
          r.sender,
          " \u2192 ",
          r.recipient
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 10,
          columnNumber: 3829
        }, this),
        /* @__PURE__ */ jsxDEV("span", { children: r.message }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 10,
          columnNumber: 3862
        }, this),
        /* @__PURE__ */ jsxDEV("small", { children: new Date(r.date).toLocaleString() }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 10,
          columnNumber: 3886
        }, this)
      ] }, r.id, true, {
        fileName: "<stdin>",
        lineNumber: 10,
        columnNumber: 3676
      }, this)) }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 10,
        columnNumber: 3623
      }, this),
      /* @__PURE__ */ jsxDEV("div", { className: "pagination", children: [
        /* @__PURE__ */ jsxDEV("span", { children: [
          filtered.length,
          " results"
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 10,
          columnNumber: 3981
        }, this),
        /* @__PURE__ */ jsxDEV("button", { className: "btn btn-soft", disabled: !page, onClick: () => setPage(page - 1), children: "Previous" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 10,
          columnNumber: 4019
        }, this),
        /* @__PURE__ */ jsxDEV("span", { children: [
          "Page ",
          page + 1,
          " of ",
          Math.max(1, Math.ceil(filtered.length / 5))
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 10,
          columnNumber: 4116
        }, this),
        /* @__PURE__ */ jsxDEV("button", { className: "btn btn-soft", disabled: (page + 1) * 5 >= filtered.length, onClick: () => setPage(page + 1), children: "Next" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 10,
          columnNumber: 4188
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 10,
        columnNumber: 3953
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 10,
      columnNumber: 2622
    }, this),
    detail && /* @__PURE__ */ jsxDEV(Fragment, { children: [
      /* @__PURE__ */ jsxDEV("button", { className: "drawer-shade", "aria-label": "Close activity details", onClick: () => setDetail(null) }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 10,
        columnNumber: 4330
      }, this),
      /* @__PURE__ */ jsxDEV("aside", { className: "activity-drawer glass", children: [
        /* @__PURE__ */ jsxDEV("button", { className: "drawer-close icon-btn", "aria-label": "Close", onClick: () => setDetail(null), children: "\xD7" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 10,
          columnNumber: 4471
        }, this),
        /* @__PURE__ */ jsxDEV("span", { className: "eyebrow", children: "Activity details" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 10,
          columnNumber: 4572
        }, this),
        /* @__PURE__ */ jsxDEV(IconGlyph, { name: detail.emotion }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 10,
          columnNumber: 4621
        }, this),
        /* @__PURE__ */ jsxDEV("h2", { className: "serif", children: detail.emotion }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 10,
          columnNumber: 4655
        }, this),
        /* @__PURE__ */ jsxDEV("p", { className: "drawer-message", children: [
          "\u201C",
          detail.message,
          "\u201D"
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 10,
          columnNumber: 4698
        }, this),
        /* @__PURE__ */ jsxDEV("div", { children: [
          /* @__PURE__ */ jsxDEV("small", { children: "From" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 10,
            columnNumber: 4755
          }, this),
          /* @__PURE__ */ jsxDEV("b", { children: detail.sender }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 10,
            columnNumber: 4774
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 10,
          columnNumber: 4750
        }, this),
        /* @__PURE__ */ jsxDEV("div", { children: [
          /* @__PURE__ */ jsxDEV("small", { children: "To" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 10,
            columnNumber: 4807
          }, this),
          /* @__PURE__ */ jsxDEV("b", { children: detail.recipient }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 10,
            columnNumber: 4824
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 10,
          columnNumber: 4802
        }, this),
        /* @__PURE__ */ jsxDEV("div", { children: [
          /* @__PURE__ */ jsxDEV("small", { children: "Sent" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 10,
            columnNumber: 4860
          }, this),
          /* @__PURE__ */ jsxDEV("b", { children: new Date(detail.date).toLocaleString() }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 10,
            columnNumber: 4879
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 10,
          columnNumber: 4855
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 10,
        columnNumber: 4430
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 10,
      columnNumber: 4328
    }, this)
  ] }, void 0, true, {
    fileName: "<stdin>",
    lineNumber: 10,
    columnNumber: 1337
  }, this);
}
export {
  AdminActivities,
  AdminDashboard
};
