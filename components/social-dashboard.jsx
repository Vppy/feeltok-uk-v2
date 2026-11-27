import { jsxDEV } from "react/jsx-dev-runtime";
import React, { useState } from "react";
import { ArrowRight, Bell, CalendarDays, Heart, Send, Wind } from "lucide-react";
import { sendFeeling } from "../lib/api.ts";
const moods = [["Love", "\u2665", "#A2646A"], ["Gratitude", "\u2726", "#D6B294"], ["Apology", "\u25CC", "#F3C4C6"], ["Appreciation", "\u273F", "#C9868D"], ["Mindfulness", "\u2727", "#B89A7A"], ["Thank You", "\u2661", "#E6A4A8"]];
const friends = ["Amelia Rose", "Jonah Chen", "Lena Morales"];
function go(p) {
  history.pushState({}, "", p);
  dispatchEvent(new PopStateEvent("popstate"));
}
function Glyph({ name }) {
  let m = moods.find((x) => x[0] === name) || moods[0];
  return /* @__PURE__ */ jsxDEV("span", { className: "dash-glyph", style: { background: m[2] + "2b", color: m[2] }, children: m[1] }, void 0, false, {
    fileName: "<stdin>",
    lineNumber: 2,
    columnNumber: 399
  }, this);
}
function Dashboard({ toast }) {
  const [emotion, setEmotion] = useState("Love"), [message, setMessage] = useState(""), [to, setTo] = useState(friends[0]), [day, setDay] = useState(null), [recent, setRecent] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("feel-activities") || "null") || [{ id: "d1", type: "Love", direction: "received", from: "Amelia Rose", to: "Maya Chen", message: "Thinking of you, always.", time: "2 hours ago", date: Date.now() - 72e5 }, { id: "d2", type: "Gratitude", direction: "sent", from: "Maya Chen", to: "Jonah Chen", message: "Thank you for making the long drive feel like no time at all.", time: "Yesterday", date: Date.now() - 864e5 }];
    } catch {
      return [];
    }
  });
  let today = /* @__PURE__ */ new Date(), hour = today.getHours(), greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening", index = Math.min(100, 74 + recent.filter((a) => a.direction === "sent").length), monthDays = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate(), monthStart = (new Date(today.getFullYear(), today.getMonth(), 1).getDay() + 6) % 7;
  const send = async () => {
    if (!message.trim()) return toast?.("Add a few words first");
    try {
      await sendFeeling({ emotion, message, recipient: to });
    } catch {
    }
    let item = { id: "d-" + Date.now(), type: emotion, direction: "sent", from: "Maya Chen", to, message: message.trim(), time: "Just now", date: Date.now(), audience: "One friend" };
    let next = [item, ...recent];
    setRecent(next);
    localStorage.setItem("feel-activities", JSON.stringify(next));
    setMessage("");
    toast?.("Your feeling is on its way \u2728");
  };
  return /* @__PURE__ */ jsxDEV("div", { className: "social-dashboard", children: [
    /* @__PURE__ */ jsxDEV("section", { className: "ink-hero", children: /* @__PURE__ */ jsxDEV("div", { className: "row", children: [
      /* @__PURE__ */ jsxDEV("span", { className: "avatar large", children: "MC" }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 1532
      }, this),
      /* @__PURE__ */ jsxDEV("div", { children: [
        /* @__PURE__ */ jsxDEV("div", { className: "eyebrow", style: { color: "#D6B294" }, children: (/* @__PURE__ */ new Date()).toLocaleDateString(void 0, { weekday: "long", month: "long", day: "numeric" }) }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 1577
        }, this),
        /* @__PURE__ */ jsxDEV("h1", { className: "serif", style: { fontSize: 34, margin: "3px 0" }, children: [
          greeting,
          ", Maya."
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 1720
        }, this),
        /* @__PURE__ */ jsxDEV("span", { style: { opacity: 0.7, fontSize: 13 }, children: "A little feeling can go a long way." }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 1801
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 1572
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 3,
      columnNumber: 1511
    }, this) }, void 0, false, {
      fileName: "<stdin>",
      lineNumber: 3,
      columnNumber: 1481
    }, this),
    /* @__PURE__ */ jsxDEV("div", { className: "dash-grid", children: [
      /* @__PURE__ */ jsxDEV("section", { className: "card neu-raised index-card", children: [
        /* @__PURE__ */ jsxDEV("div", { children: [
          /* @__PURE__ */ jsxDEV("div", { className: "eyebrow", children: "Your Emotions Index" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 1984
          }, this),
          /* @__PURE__ */ jsxDEV("h2", { className: "serif", style: { fontSize: 28, margin: "10px 0 5px" }, children: "Growing gently." }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 2034
          }, this),
          /* @__PURE__ */ jsxDEV("p", { className: "muted small", children: [
            "You showed up for your people",
            /* @__PURE__ */ jsxDEV("br", {}, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 3,
              columnNumber: 2174
            }, this),
            "this week. ",
            /* @__PURE__ */ jsxDEV("span", { className: "orange", children: "\u2191 8 since last week" }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 3,
              columnNumber: 2190
            }, this)
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 2118
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 1979
        }, this),
        /* @__PURE__ */ jsxDEV("div", { className: "ring", children: [
          /* @__PURE__ */ jsxDEV("svg", { viewBox: "0 0 120 120", children: [
            /* @__PURE__ */ jsxDEV("circle", { className: "track", cx: "60", cy: "60", r: "50" }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 3,
              columnNumber: 2300
            }, this),
            /* @__PURE__ */ jsxDEV("circle", { className: "progress", cx: "60", cy: "60", r: "50", style: { strokeDashoffset: 314 * (1 - index / 100) } }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 3,
              columnNumber: 2350
            }, this)
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 2273
          }, this),
          /* @__PURE__ */ jsxDEV("div", { className: "ring-value", children: [
            /* @__PURE__ */ jsxDEV("strong", { children: index }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 3,
              columnNumber: 2482
            }, this),
            /* @__PURE__ */ jsxDEV("small", { children: "index" }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 3,
              columnNumber: 2506
            }, this)
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 2454
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 2251
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 1931
      }, this),
      /* @__PURE__ */ jsxDEV("section", { className: "card neu-raised", children: [
        /* @__PURE__ */ jsxDEV("div", { className: "between", children: [
          /* @__PURE__ */ jsxDEV("div", { children: [
            /* @__PURE__ */ jsxDEV("div", { className: "eyebrow", children: "Your Emotions Block" }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 3,
              columnNumber: 2615
            }, this),
            /* @__PURE__ */ jsxDEV("div", { className: "muted small", children: "Care, taking shape" }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 3,
              columnNumber: 2665
            }, this)
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 2610
          }, this),
          /* @__PURE__ */ jsxDEV("button", { className: "icon-btn", "aria-label": "Explore mindfulness", onClick: () => go("/mindfulness"), children: /* @__PURE__ */ jsxDEV(Wind, { size: 16 }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 2819
          }, this) }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 2724
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 2585
        }, this),
        /* @__PURE__ */ jsxDEV("div", { className: "block-widget", children: /* @__PURE__ */ jsxDEV("div", { className: "block-bars", children: moods.map((m, i) => /* @__PURE__ */ jsxDEV("i", { title: m[0], style: { height: 45 + (recent.filter((x) => x.type === m[0]).length + i * 13) % 65, background: "linear-gradient(160deg," + m[2] + ",#FFF5F7)" } }, m[0], false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 2927
        }, this)) }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 2881
        }, this) }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 2851
        }, this),
        /* @__PURE__ */ jsxDEV("div", { className: "block-legend", children: moods.map((m) => /* @__PURE__ */ jsxDEV("i", { title: m[0], style: { background: m[2] } }, m[0], false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 3138
        }, this)) }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 3094
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 2548
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 3,
      columnNumber: 1904
    }, this),
    /* @__PURE__ */ jsxDEV("section", { className: "card neu-raised send-card", children: [
      /* @__PURE__ */ jsxDEV("div", { className: "between", children: [
        /* @__PURE__ */ jsxDEV("div", { children: [
          /* @__PURE__ */ jsxDEV("div", { className: "eyebrow orange", children: "Send a feeling" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 3293
          }, this),
          /* @__PURE__ */ jsxDEV("h2", { className: "serif", style: { fontSize: 26, margin: "5px 0" }, children: "What\u2019s on your heart?" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 3345
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 3288
        }, this),
        /* @__PURE__ */ jsxDEV(Glyph, { name: emotion }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 3436
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 3263
      }, this),
      /* @__PURE__ */ jsxDEV("div", { className: "emotion-select", children: moods.map((m) => /* @__PURE__ */ jsxDEV("button", { className: emotion === m[0] ? "selected" : "", onClick: () => setEmotion(m[0]), children: [
        /* @__PURE__ */ jsxDEV(Glyph, { name: m[0] }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 3602
        }, this),
        m[0]
      ] }, m[0], true, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 3511
      }, this)) }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 3465
      }, this),
      /* @__PURE__ */ jsxDEV("div", { className: "dashboard-composer", children: [
        /* @__PURE__ */ jsxDEV("label", { className: "field", children: [
          /* @__PURE__ */ jsxDEV("span", { children: "To" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 3706
          }, this),
          /* @__PURE__ */ jsxDEV("select", { className: "input", value: to, onChange: (e) => setTo(e.target.value), children: friends.map((x) => /* @__PURE__ */ jsxDEV("option", { children: x }, x, false, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 3810
          }, this)) }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 3721
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 3681
        }, this),
        /* @__PURE__ */ jsxDEV("label", { className: "field", children: [
          /* @__PURE__ */ jsxDEV("span", { children: "Share with" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 3882
          }, this),
          /* @__PURE__ */ jsxDEV("select", { className: "input", children: [
            /* @__PURE__ */ jsxDEV("option", { children: "One friend" }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 3,
              columnNumber: 3931
            }, this),
            /* @__PURE__ */ jsxDEV("option", { children: "All friends" }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 3,
              columnNumber: 3958
            }, this),
            /* @__PURE__ */ jsxDEV("option", { children: "Selected friends" }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 3,
              columnNumber: 3986
            }, this),
            /* @__PURE__ */ jsxDEV("option", { children: "Specific group" }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 3,
              columnNumber: 4019
            }, this)
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 3905
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 3857
        }, this),
        /* @__PURE__ */ jsxDEV("div", { className: "field dash-message-field", children: [
          /* @__PURE__ */ jsxDEV("label", { htmlFor: "dash-feeling", children: "Your message" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 4109
          }, this),
          /* @__PURE__ */ jsxDEV("div", { className: "row", children: [
            /* @__PURE__ */ jsxDEV("input", { id: "dash-feeling", className: "input", value: message, onChange: (e) => setMessage(e.target.value), onKeyDown: (e) => e.key === "Enter" && send(), placeholder: "Write a little something\u2026" }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 3,
              columnNumber: 4180
            }, this),
            /* @__PURE__ */ jsxDEV("button", { className: "btn btn-primary", onClick: send, children: [
              /* @__PURE__ */ jsxDEV(Send, { size: 16 }, void 0, false, {
                fileName: "<stdin>",
                lineNumber: 3,
                columnNumber: 4411
              }, this),
              " Send"
            ] }, void 0, true, {
              fileName: "<stdin>",
              lineNumber: 3,
              columnNumber: 4360
            }, this)
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 4159
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 4067
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 3645
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 3,
      columnNumber: 3216
    }, this),
    /* @__PURE__ */ jsxDEV("div", { className: "dash-grid", children: [
      /* @__PURE__ */ jsxDEV("section", { className: "card neu-raised", children: [
        /* @__PURE__ */ jsxDEV("div", { className: "between", children: [
          /* @__PURE__ */ jsxDEV("div", { children: [
            /* @__PURE__ */ jsxDEV("div", { className: "eyebrow", children: "Happiness Calendar" }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 3,
              columnNumber: 4564
            }, this),
            /* @__PURE__ */ jsxDEV("h3", { className: "serif", style: { fontSize: 24, margin: "5px 0" }, children: "This month, in feelings." }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 3,
              columnNumber: 4613
            }, this)
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 4559
          }, this),
          /* @__PURE__ */ jsxDEV("button", { className: "icon-btn", "aria-label": "Open full calendar", onClick: () => go("/calendar"), children: /* @__PURE__ */ jsxDEV(CalendarDays, { size: 17 }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 4798
          }, this) }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 4707
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 4534
        }, this),
        /* @__PURE__ */ jsxDEV("div", { className: "mini-month-labels", children: "MTWTFSS".split("").map((d, i) => /* @__PURE__ */ jsxDEV("span", { children: d }, i, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 4905
        }, this)) }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 4838
        }, this),
        /* @__PURE__ */ jsxDEV("div", { className: "calendar-grid", children: Array.from({ length: 42 }, (_, i) => {
          let n = i - monthStart + 1;
          if (n < 1 || n > monthDays) return /* @__PURE__ */ jsxDEV("span", { className: "day-empty" }, "blank-" + i, false, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 5048
          }, this);
          let count = recent.filter((a) => new Date(a.date || Date.now()).getDate() === n).length;
          return /* @__PURE__ */ jsxDEV("button", { className: "day " + (count ? "marked " : "") + (day === n ? "active" : ""), onClick: () => setDay(n), "aria-label": "Day " + n + ", " + count + " activities", children: n }, n, false, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 5180
          }, this);
        }) }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 4937
        }, this),
        /* @__PURE__ */ jsxDEV("button", { className: "text-link", onClick: () => go("/calendar"), children: [
          "View full calendar ",
          /* @__PURE__ */ jsxDEV(ArrowRight, { size: 15 }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 5429
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 5350
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 4497
      }, this),
      /* @__PURE__ */ jsxDEV("section", { className: "card neu-raised", children: [
        /* @__PURE__ */ jsxDEV("div", { className: "eyebrow", children: "A moment to pause" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 5508
        }, this),
        /* @__PURE__ */ jsxDEV("h3", { className: "serif", style: { fontSize: 26, margin: "10px 0" }, children: "Take one soft breath." }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 5556
        }, this),
        /* @__PURE__ */ jsxDEV("p", { className: "muted", children: "Notice where your shoulders are. Let them rest. You can reach out when you\u2019re ready." }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 5642
        }, this),
        /* @__PURE__ */ jsxDEV("button", { className: "btn btn-soft", onClick: () => go("/mindfulness"), children: [
          "Explore mindfulness ",
          /* @__PURE__ */ jsxDEV(Wind, { size: 16 }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 5837
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 5751
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 5471
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 3,
      columnNumber: 4470
    }, this),
    /* @__PURE__ */ jsxDEV("section", { className: "card neu-raised", style: { marginTop: 18 }, children: [
      /* @__PURE__ */ jsxDEV("div", { className: "between", children: [
        /* @__PURE__ */ jsxDEV("div", { children: [
          /* @__PURE__ */ jsxDEV("div", { className: "eyebrow", children: "Recent activity" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 5969
          }, this),
          /* @__PURE__ */ jsxDEV("h3", { className: "serif", style: { fontSize: 24, margin: "5px 0 13px" }, children: "A little love, lately." }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 6015
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 5964
        }, this),
        /* @__PURE__ */ jsxDEV("button", { className: "text-link", onClick: () => go("/timeline"), children: [
          "See all ",
          /* @__PURE__ */ jsxDEV(ArrowRight, { size: 15 }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 6180
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 6112
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 5939
      }, this),
      /* @__PURE__ */ jsxDEV("div", { className: "activity-list", children: recent.slice(0, 4).map((a) => /* @__PURE__ */ jsxDEV("div", { className: "activity-item", children: [
        /* @__PURE__ */ jsxDEV(Glyph, { name: a.type }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 6317
        }, this),
        /* @__PURE__ */ jsxDEV("div", { children: [
          /* @__PURE__ */ jsxDEV("p", { children: a.direction === "sent" ? "You sent " + a.type + " to " + a.to : a.from + " sent you " + a.type }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 6344
          }, this),
          /* @__PURE__ */ jsxDEV("small", { children: [
            a.message,
            " \xB7 ",
            a.time
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 6431
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 6339
        }, this)
      ] }, a.id, true, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 6275
      }, this)) }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 6218
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 3,
      columnNumber: 5879
    }, this)
  ] }, void 0, true, {
    fileName: "<stdin>",
    lineNumber: 3,
    columnNumber: 1447
  }, this);
}
export {
  Dashboard as default
};
