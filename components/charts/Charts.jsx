import { Fragment, jsxDEV } from "react/jsx-dev-runtime";
import React from "react";
const shades = ["#A2646A", "#D6B294", "#F3C4C6", "#C9868D", "#B89A7A", "#E6A4A8"], emotions = ["Love", "Gratitude", "Apology", "Appreciation", "Mindfulness", "Thank You"], values = [29, 24, 17, 13, 10, 7];
const points = [14, 25, 19, 34, 28, 42, 37, 55, 43, 61, 52, 70, 62, 81, 68, 95, 76, 104, 85, 118, 92, 110, 102, 132, 117, 146, 121, 155, 143, 172];
function ActivityChart({ range }) {
  let n = range === "7 days" ? 7 : range === "30 days" ? 14 : 30, vals = points.slice(-n), max = Math.max(...vals), coords = vals.map((v, i) => i * 600 / (vals.length - 1) + "," + (160 - v / max * 132)).join(" "), area = "M " + coords.replaceAll(" ", ", L ") + " L 600 170 L 0 170 Z";
  return /* @__PURE__ */ jsxDEV(Fragment, { children: [
    /* @__PURE__ */ jsxDEV("svg", { viewBox: "0 0 600 180", className: "chart-svg", role: "img", "aria-label": "Activities rise over the last " + range, children: [
      /* @__PURE__ */ jsxDEV("defs", { children: /* @__PURE__ */ jsxDEV("linearGradient", { id: "roseFill", x1: "0", y1: "0", x2: "0", y2: "1", children: [
        /* @__PURE__ */ jsxDEV("stop", { offset: "0", stopColor: "#E6A4A8", stopOpacity: ".55" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 459
        }, this),
        /* @__PURE__ */ jsxDEV("stop", { offset: "1", stopColor: "#E6A4A8", stopOpacity: ".02" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 515
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 401
      }, this) }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 395
      }, this),
      /* @__PURE__ */ jsxDEV("path", { d: area, fill: "url(#roseFill)" }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 595
      }, this),
      /* @__PURE__ */ jsxDEV("polyline", { points: coords, fill: "none", stroke: "#A2646A", strokeWidth: "3", strokeLinecap: "round", strokeLinejoin: "round" }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 633
      }, this),
      vals.map((v, i) => /* @__PURE__ */ jsxDEV("circle", { cx: i * 600 / (vals.length - 1), cy: 160 - v / max * 132, r: "2.5", fill: "#A2646A" }, i, false, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 767
      }, this))
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 3,
      columnNumber: 283
    }, this),
    /* @__PURE__ */ jsxDEV("table", { className: "chart-data", children: [
      /* @__PURE__ */ jsxDEV("caption", { children: "Activities over time sample" }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 891
      }, this),
      /* @__PURE__ */ jsxDEV("tbody", { children: /* @__PURE__ */ jsxDEV("tr", { children: vals.slice(0, 8).map((v, i) => /* @__PURE__ */ jsxDEV("td", { children: v }, i, false, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 976
      }, this)) }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 944
      }, this) }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 937
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 3,
      columnNumber: 861
    }, this)
  ] }, void 0, true, {
    fileName: "<stdin>",
    lineNumber: 3,
    columnNumber: 281
  }, this);
}
function EmotionChart() {
  let offset = 0;
  return /* @__PURE__ */ jsxDEV("div", { className: "donut-wrap", children: [
    /* @__PURE__ */ jsxDEV("svg", { viewBox: "0 0 120 120", className: "donut-svg", role: "img", "aria-label": "Emotion distribution: Gratitude 29%, Love 24%, Apology 17%, Appreciation 13%, Mindfulness 10%, Thank You 7%", children: [
      /* @__PURE__ */ jsxDEV("circle", { cx: "60", cy: "60", r: "43", fill: "none", stroke: "#F8E8D8", strokeWidth: "16" }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 4,
        columnNumber: 261
      }, this),
      values.map((v, i) => {
        let length = 2 * Math.PI * 43 * v / 100, o = offset;
        offset += length;
        return /* @__PURE__ */ jsxDEV("circle", { cx: "60", cy: "60", r: "43", fill: "none", stroke: shades[i], strokeWidth: "16", strokeDasharray: length + " " + (270 - length), strokeDashoffset: -o, transform: "rotate(-90 60 60)" }, i, false, {
          fileName: "<stdin>",
          lineNumber: 4,
          columnNumber: 420
        }, this);
      }),
      /* @__PURE__ */ jsxDEV("text", { x: "60", y: "58", textAnchor: "middle", className: "donut-total", children: "2.4k" }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 4,
        columnNumber: 605
      }, this),
      /* @__PURE__ */ jsxDEV("text", { x: "60", y: "74", textAnchor: "middle", className: "donut-caption", children: "moments" }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 4,
        columnNumber: 680
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 4,
      columnNumber: 80
    }, this),
    /* @__PURE__ */ jsxDEV("div", { className: "chart-legend", children: emotions.map((e, i) => /* @__PURE__ */ jsxDEV("span", { children: [
      /* @__PURE__ */ jsxDEV("i", { style: { background: shades[i] } }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 4,
        columnNumber: 831
      }, this),
      e,
      /* @__PURE__ */ jsxDEV("b", { children: [
        values[i],
        "%"
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 4,
        columnNumber: 869
      }, this)
    ] }, e, true, {
      fileName: "<stdin>",
      lineNumber: 4,
      columnNumber: 817
    }, this)) }, void 0, false, {
      fileName: "<stdin>",
      lineNumber: 4,
      columnNumber: 766
    }, this),
    /* @__PURE__ */ jsxDEV("table", { className: "chart-data", children: /* @__PURE__ */ jsxDEV("tbody", { children: emotions.map((e, i) => /* @__PURE__ */ jsxDEV("tr", { children: [
      /* @__PURE__ */ jsxDEV("th", { children: e }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 4,
        columnNumber: 973
      }, this),
      /* @__PURE__ */ jsxDEV("td", { children: [
        values[i],
        "%"
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 4,
        columnNumber: 985
      }, this)
    ] }, e, true, {
      fileName: "<stdin>",
      lineNumber: 4,
      columnNumber: 961
    }, this)) }, void 0, false, {
      fileName: "<stdin>",
      lineNumber: 4,
      columnNumber: 933
    }, this) }, void 0, false, {
      fileName: "<stdin>",
      lineNumber: 4,
      columnNumber: 903
    }, this)
  ] }, void 0, true, {
    fileName: "<stdin>",
    lineNumber: 4,
    columnNumber: 52
  }, this);
}
function TopEmotions() {
  return /* @__PURE__ */ jsxDEV("div", { className: "bar-chart", children: emotions.map((e, i) => /* @__PURE__ */ jsxDEV("div", { className: "bar-row", children: [
    /* @__PURE__ */ jsxDEV("span", { children: e }, void 0, false, {
      fileName: "<stdin>",
      lineNumber: 5,
      columnNumber: 119
    }, this),
    /* @__PURE__ */ jsxDEV("div", { children: /* @__PURE__ */ jsxDEV("i", { style: { width: values[i] * 3 + "%", background: shades[i] } }, void 0, false, {
      fileName: "<stdin>",
      lineNumber: 5,
      columnNumber: 140
    }, this) }, void 0, false, {
      fileName: "<stdin>",
      lineNumber: 5,
      columnNumber: 135
    }, this),
    /* @__PURE__ */ jsxDEV("b", { children: [
      values[i],
      "%"
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 5,
      columnNumber: 205
    }, this)
  ] }, e, true, {
    fileName: "<stdin>",
    lineNumber: 5,
    columnNumber: 86
  }, this)) }, void 0, false, {
    fileName: "<stdin>",
    lineNumber: 5,
    columnNumber: 38
  }, this);
}
function InviteFunnel() {
  return /* @__PURE__ */ jsxDEV("div", { className: "funnel-chart", children: [["Invites sent", 936], ["Opened", 812], ["Accepted", 684]].map(([l, v], i) => /* @__PURE__ */ jsxDEV("div", { className: "funnel-row f" + i, children: [
    /* @__PURE__ */ jsxDEV("span", { children: l }, void 0, false, {
      fileName: "<stdin>",
      lineNumber: 6,
      columnNumber: 182
    }, this),
    /* @__PURE__ */ jsxDEV("b", { children: v.toLocaleString() }, void 0, false, {
      fileName: "<stdin>",
      lineNumber: 6,
      columnNumber: 198
    }, this)
  ] }, l, true, {
    fileName: "<stdin>",
    lineNumber: 6,
    columnNumber: 140
  }, this)) }, void 0, false, {
    fileName: "<stdin>",
    lineNumber: 6,
    columnNumber: 39
  }, this);
}
export {
  ActivityChart,
  EmotionChart,
  InviteFunnel,
  TopEmotions
};
