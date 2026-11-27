import { Fragment, jsxDEV } from "react/jsx-dev-runtime";
import React, { useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
const emotions = ["Love", "Gratitude", "Apology", "Appreciation", "Mindfulness", "Thank You"], colors = ["#A2646A", "#D6B294", "#F3C4C6", "#C9868D", "#B89A7A", "#E6A4A8"], icons = ["\u2665", "\u2726", "\u25CC", "\u273F", "\u2727", "\u2661"];
function goto(p) {
  history.pushState({}, "", p);
  dispatchEvent(new PopStateEvent("popstate"));
}
function Calendar() {
  const [month, setMonth] = useState(/* @__PURE__ */ new Date()), [selected, setSelected] = useState(null), [busy, setBusy] = useState(false), ref = useRef(null);
  const y = month.getFullYear(), m = month.getMonth(), days = new Date(y, m + 1, 0).getDate(), offset = (new Date(y, m, 1).getDay() + 6) % 7;
  const data = useMemo(() => {
    let out = {};
    [2, 4, 7, 9, 11, 14, 17, 19, 22, 25, 27].forEach((d) => {
      if (d <= days) out[d] = Array.from({ length: 1 + d % 3 }, (_, i) => ({ mood: emotions[(d + i * 2) % 6], kind: ["Mindfulness", "Sent", "Received"][i], time: 9 + i * 2 + ":00 " + (i ? "PM" : "AM"), text: ["Breathing practice", "A note of gratitude", "A little love from Amelia"][i % 3] }));
    });
    return out;
  }, [days, m, y]);
  const cells = [...Array(offset).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  const total = Object.values(data).flat().length, active = Object.keys(data).length;
  const change = (n) => {
    setBusy(true);
    setSelected(null);
    setMonth(new Date(y, m + n, 1));
    setTimeout(() => setBusy(false), 300);
  };
  const keydown = (e) => {
    let delta = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 7, ArrowUp: -7 }[e.key];
    if (delta) {
      e.preventDefault();
      let d = Math.max(1, Math.min(days, (selected || 1) + delta));
      setSelected(d);
      requestAnimationFrame(() => ref.current?.querySelector("[aria-selected=true]")?.focus());
    }
    if (e.key === "Enter" && selected) setSelected(selected);
  };
  const list = data[selected] || [];
  return /* @__PURE__ */ jsxDEV("div", { className: "feature-page calendar-page", children: [
    /* @__PURE__ */ jsxDEV("div", { className: "section-heading calendar-top", children: [
      /* @__PURE__ */ jsxDEV("div", { children: [
        /* @__PURE__ */ jsxDEV("span", { className: "eyebrow", children: "Little moments, gathered" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 4,
          columnNumber: 103
        }, this),
        /* @__PURE__ */ jsxDEV("h1", { className: "serif", children: "Happiness calendar" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 4,
          columnNumber: 160
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 4,
        columnNumber: 98
      }, this),
      /* @__PURE__ */ jsxDEV("div", { className: "month-controls", children: [
        /* @__PURE__ */ jsxDEV("button", { className: "icon-btn", "aria-label": "Previous month", onClick: () => change(-1), children: /* @__PURE__ */ jsxDEV(ArrowLeft, { size: 17 }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 4,
          columnNumber: 325
        }, this) }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 4,
          columnNumber: 243
        }, this),
        /* @__PURE__ */ jsxDEV("button", { className: "btn btn-soft", onClick: () => {
          setMonth(/* @__PURE__ */ new Date());
          setSelected((/* @__PURE__ */ new Date()).getDate());
        }, children: "Today" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 4,
          columnNumber: 356
        }, this),
        /* @__PURE__ */ jsxDEV("button", { className: "icon-btn", "aria-label": "Next month", onClick: () => change(1), children: /* @__PURE__ */ jsxDEV(ArrowRight, { size: 17 }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 4,
          columnNumber: 551
        }, this) }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 4,
          columnNumber: 474
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 4,
        columnNumber: 211
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 4,
      columnNumber: 52
    }, this),
    /* @__PURE__ */ jsxDEV("div", { className: "calendar-summary", children: [["Active days", active], ["Current streak", "4 days"], ["Most felt", emotions[(m + 2) % 6]], ["Activities", total]].map(([k, v]) => /* @__PURE__ */ jsxDEV("div", { className: "summary-card neu-raised", children: [
      /* @__PURE__ */ jsxDEV("span", { className: "eyebrow", children: k }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 4,
        columnNumber: 798
      }, this),
      /* @__PURE__ */ jsxDEV("b", { children: v }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 4,
        columnNumber: 834
      }, this)
    ] }, k, true, {
      fileName: "<stdin>",
      lineNumber: 4,
      columnNumber: 749
    }, this)) }, void 0, false, {
      fileName: "<stdin>",
      lineNumber: 4,
      columnNumber: 595
    }, this),
    /* @__PURE__ */ jsxDEV("section", { className: "calendar-board neu-raised " + (busy ? "calendar-loading" : ""), children: [
      /* @__PURE__ */ jsxDEV("div", { className: "month-label", children: [
        /* @__PURE__ */ jsxDEV("b", { className: "serif", children: month.toLocaleDateString(void 0, { month: "long", year: "numeric" }) }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 4,
          columnNumber: 966
        }, this),
        /* @__PURE__ */ jsxDEV("span", { className: "muted small", children: "One day at a time" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 4,
          columnNumber: 1058
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 4,
        columnNumber: 937
      }, this),
      /* @__PURE__ */ jsxDEV("div", { role: "grid", "aria-label": month.toLocaleDateString(void 0, { month: "long", year: "numeric" }), className: "calendar-grid-days", onKeyDown: keydown, children: [
        /* @__PURE__ */ jsxDEV("div", { role: "row", className: "calendar-weekdays", children: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => /* @__PURE__ */ jsxDEV("span", { role: "columnheader", children: d }, d, false, {
          fileName: "<stdin>",
          lineNumber: 4,
          columnNumber: 1363
        }, this)) }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 4,
          columnNumber: 1265
        }, this),
        /* @__PURE__ */ jsxDEV("div", { className: "calendar-cells", ref, children: cells.map((d, i) => d === null ? /* @__PURE__ */ jsxDEV("span", { role: "gridcell" }, "e" + i, false, {
          fileName: "<stdin>",
          lineNumber: 4,
          columnNumber: 1484
        }, this) : /* @__PURE__ */ jsxDEV("button", { type: "button", role: "gridcell", "aria-selected": selected === d, "aria-label": d + " " + month.toLocaleDateString(void 0, { month: "long" }) + ", " + (data[d]?.length || 0) + " activities" + (data[d] ? ", mostly " + data[d][0].mood : ""), className: "calendar-day " + (selected === d ? "selected " : "") + (d === (/* @__PURE__ */ new Date()).getDate() && m === (/* @__PURE__ */ new Date()).getMonth() ? "is-today" : ""), onClick: () => setSelected(d), children: [
          /* @__PURE__ */ jsxDEV("span", { children: d }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 4,
            columnNumber: 1901
          }, this),
          data[d] && /* @__PURE__ */ jsxDEV("span", { className: "mood-dots", "aria-hidden": "true", children: data[d].slice(0, 3).map((x, j) => /* @__PURE__ */ jsxDEV("i", { style: { background: colors[emotions.indexOf(x.mood)] } }, j, false, {
            fileName: "<stdin>",
            lineNumber: 4,
            columnNumber: 2005
          }, this)) }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 4,
            columnNumber: 1927
          }, this)
        ] }, d, true, {
          fileName: "<stdin>",
          lineNumber: 4,
          columnNumber: 1520
        }, this)) }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 4,
          columnNumber: 1415
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 4,
        columnNumber: 1118
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 4,
      columnNumber: 858
    }, this),
    /* @__PURE__ */ jsxDEV("div", { className: "emotion-legend", children: [
      /* @__PURE__ */ jsxDEV("span", { className: "eyebrow", children: "Emotion colors" }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 4,
        columnNumber: 2146
      }, this),
      emotions.map((e, i) => /* @__PURE__ */ jsxDEV("span", { children: [
        /* @__PURE__ */ jsxDEV("i", { style: { background: colors[i] } }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 4,
          columnNumber: 2228
        }, this),
        e
      ] }, e, true, {
        fileName: "<stdin>",
        lineNumber: 4,
        columnNumber: 2214
      }, this))
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 4,
      columnNumber: 2114
    }, this),
    selected !== null && /* @__PURE__ */ jsxDEV(Fragment, { children: [
      /* @__PURE__ */ jsxDEV("button", { className: "calendar-shade", "aria-label": "Close day details", onClick: () => setSelected(null) }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 4,
        columnNumber: 2301
      }, this),
      /* @__PURE__ */ jsxDEV("aside", { className: "day-panel glass", children: [
        /* @__PURE__ */ jsxDEV("div", { className: "between", children: [
          /* @__PURE__ */ jsxDEV("div", { children: [
            /* @__PURE__ */ jsxDEV("span", { className: "eyebrow", children: "Day details" }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 4,
              columnNumber: 2465
            }, this),
            /* @__PURE__ */ jsxDEV("h2", { className: "serif", children: [
              month.toLocaleDateString(void 0, { month: "long" }),
              " ",
              selected
            ] }, void 0, true, {
              fileName: "<stdin>",
              lineNumber: 4,
              columnNumber: 2509
            }, this)
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 4,
            columnNumber: 2460
          }, this),
          /* @__PURE__ */ jsxDEV("button", { className: "icon-btn", "aria-label": "Close details", onClick: () => setSelected(null), children: /* @__PURE__ */ jsxDEV(X, { size: 17 }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 4,
            columnNumber: 2693
          }, this) }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 4,
            columnNumber: 2605
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 4,
          columnNumber: 2435
        }, this),
        list.length === 0 ? /* @__PURE__ */ jsxDEV("div", { className: "day-empty", children: [
          /* @__PURE__ */ jsxDEV("div", { children: "\u2600" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 4,
            columnNumber: 2766
          }, this),
          /* @__PURE__ */ jsxDEV("b", { children: "A little open space." }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 4,
            columnNumber: 2778
          }, this),
          /* @__PURE__ */ jsxDEV("span", { className: "muted", children: "No activities recorded this day." }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 4,
            columnNumber: 2805
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 4,
          columnNumber: 2739
        }, this) : /* @__PURE__ */ jsxDEV("div", { className: "day-activities", children: list.map((a, i) => /* @__PURE__ */ jsxDEV("article", { className: "day-activity", children: [
          /* @__PURE__ */ jsxDEV("span", { className: "day-mood", style: { background: colors[emotions.indexOf(a.mood)] }, children: icons[emotions.indexOf(a.mood)] }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 4,
            columnNumber: 2966
          }, this),
          /* @__PURE__ */ jsxDEV("div", { children: [
            /* @__PURE__ */ jsxDEV("div", { className: "between", children: [
              /* @__PURE__ */ jsxDEV("b", { children: a.kind }, void 0, false, {
                fileName: "<stdin>",
                lineNumber: 4,
                columnNumber: 3117
              }, this),
              /* @__PURE__ */ jsxDEV("small", { children: a.time }, void 0, false, {
                fileName: "<stdin>",
                lineNumber: 4,
                columnNumber: 3132
              }, this)
            ] }, void 0, true, {
              fileName: "<stdin>",
              lineNumber: 4,
              columnNumber: 3092
            }, this),
            /* @__PURE__ */ jsxDEV("p", { children: a.text }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 4,
              columnNumber: 3161
            }, this),
            /* @__PURE__ */ jsxDEV("span", { className: "muted small", children: "Maya Chen" }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 4,
              columnNumber: 3176
            }, this)
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 4,
            columnNumber: 3087
          }, this),
          a.kind === "Received" && /* @__PURE__ */ jsxDEV("button", { className: "ack-shortcut", onClick: (e) => e.currentTarget.textContent = "Acknowledged \u2713", children: "Acknowledge" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 4,
            columnNumber: 3250
          }, this)
        ] }, i, true, {
          fileName: "<stdin>",
          lineNumber: 4,
          columnNumber: 2924
        }, this)) }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 4,
          columnNumber: 2875
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 4,
        columnNumber: 2400
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 4,
      columnNumber: 2299
    }, this)
  ] }, void 0, true, {
    fileName: "<stdin>",
    lineNumber: 4,
    columnNumber: 8
  }, this);
}
export {
  Calendar as default
};
