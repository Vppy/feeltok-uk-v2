import React, { Fragment } from "react";

const e = React.createElement;
const shades = ["#A2646A", "#D6B294", "#F3C4C6", "#C9868D", "#B89A7A", "#E6A4A8"];
const emotions = ["Love", "Gratitude", "Apology", "Appreciation", "Mindfulness", "Thank You"];

function chartTitle(title) {
  return e("div", { className: "chart-title" }, e("h2", { className: "serif" }, title));
}

function ActivityChart({ data = [] }) {
  const values = data.map((row) => Number(row.count) || 0);
  const max = Math.max(1, ...values);
  const coords = values
    .map((value, index) => {
      const x = values.length <= 1 ? 300 : (index * 600) / (values.length - 1);
      return `${x},${160 - (value / max) * 132}`;
    })
    .join(" ");
  const area = coords ? `M ${coords.replaceAll(" ", " L ")} L 600 170 L 0 170 Z` : "M 0 170 L 600 170 Z";

  return e(
    "section",
    { className: "chart-card neu-raised" },
    chartTitle("Feelings over time"),
    values.length
      ? e(
          Fragment,
          null,
          e(
            "svg",
            { viewBox: "0 0 600 180", className: "chart-svg", role: "img", "aria-label": "Activities over time" },
            e(
              "defs",
              null,
              e(
                "linearGradient",
                { id: "roseFill", x1: "0", y1: "0", x2: "0", y2: "1" },
                e("stop", { offset: "0", stopColor: "#E6A4A8", stopOpacity: ".55" }),
                e("stop", { offset: "1", stopColor: "#E6A4A8", stopOpacity: ".02" })
              )
            ),
            e("path", { d: area, fill: "url(#roseFill)" }),
            e("polyline", { points: coords, fill: "none", stroke: "#A2646A", strokeWidth: "3", strokeLinecap: "round", strokeLinejoin: "round" }),
            ...values.map((value, index) =>
              e("circle", {
                key: data[index]?.date || index,
                cx: values.length <= 1 ? 300 : (index * 600) / (values.length - 1),
                cy: 160 - (value / max) * 132,
                r: "2.5",
                fill: "#A2646A"
              })
            )
          ),
          e(
            "div",
            { className: "axis-labels" },
            e("span", null, data[0]?.date || ""),
            e("span", null, data[data.length - 1]?.date || "")
          )
        )
      : e("p", { className: "chart-summary" }, "No feelings recorded in this range.")
  );
}

function EmotionChart({ data = [] }) {
  const rows = emotions.map((name, index) => {
    const match = data.find((row) => row.name === name);
    return { name, count: Number(match?.count) || 0, color: shades[index] };
  });
  const total = rows.reduce((sum, row) => sum + row.count, 0);
  const circumference = 2 * Math.PI * 43;
  let offset = 0;

  return e(
    "section",
    { className: "chart-card neu-raised" },
    chartTitle("Emotion distribution"),
    total
      ? e(
          "div",
          { className: "donut-wrap" },
          e(
            "svg",
            { viewBox: "0 0 120 120", className: "donut-svg", role: "img", "aria-label": `Emotion distribution: ${total} moments` },
            e("circle", { cx: "60", cy: "60", r: "43", fill: "none", stroke: "#F8E8D8", strokeWidth: "16" }),
            ...rows.map((row) => {
              if (!row.count) return null;
              const length = (row.count / total) * circumference;
              const dashOffset = -offset;
              offset += length;
              return e("circle", {
                key: row.name,
                cx: "60",
                cy: "60",
                r: "43",
                fill: "none",
                stroke: row.color,
                strokeWidth: "16",
                strokeDasharray: `${length} ${circumference - length}`,
                strokeDashoffset: dashOffset,
                transform: "rotate(-90 60 60)"
              });
            }),
            e("text", { x: "60", y: "58", textAnchor: "middle", className: "donut-total" }, total.toLocaleString()),
            e("text", { x: "60", y: "74", textAnchor: "middle", className: "donut-caption" }, "moments")
          ),
          e(
            "div",
            { className: "chart-legend" },
            ...rows.map((row) =>
              e(
                "span",
                { key: row.name },
                e("i", { style: { background: row.color } }),
                row.name,
                e("b", null, `${total ? Math.round((row.count / total) * 100) : 0}%`)
              )
            )
          )
        )
      : e("p", { className: "chart-summary" }, "No emotion data available.")
  );
}

function TopEmotions({ data = [] }) {
  const rows = emotions
    .map((name, index) => {
      const match = data.find((row) => row.name === name);
      return { name, count: Number(match?.count) || 0, color: shades[index] };
    })
    .sort((a, b) => b.count - a.count);
  const max = Math.max(1, ...rows.map((row) => row.count));

  return e(
    "section",
    { className: "chart-card neu-raised" },
    chartTitle("Top emotions"),
    rows.some((row) => row.count > 0)
      ? e(
          "div",
          { className: "bar-chart" },
          ...rows.map((row) =>
            e(
              "div",
              { className: "bar-row", key: row.name },
              e("span", null, row.name),
              e("div", null, e("i", { style: { width: `${(row.count / max) * 100}%`, background: row.color } })),
              e("b", null, row.count.toLocaleString())
            )
          )
        )
      : e("p", { className: "chart-summary" }, "No emotion data available.")
  );
}

function InviteFunnel({ data = {} }) {
  const sent = Number(data.sent) || 0;
  const used = Number(data.used) || 0;
  const active = Number(data.active) || 0;
  const rows = [["Invites sent", sent], ["Invites joined", used], ["Active users", active]];

  return e(
    "section",
    { className: "chart-card neu-raised" },
    chartTitle("Invite funnel"),
    e(
      "div",
      { className: "funnel-chart" },
      ...rows.map(([label, value], index) =>
        e(
          "div",
          { className: `funnel-row f${index}`, key: label },
          e("span", null, label),
          e("b", null, value.toLocaleString())
        )
      )
    )
  );
}

export { ActivityChart, EmotionChart, InviteFunnel, TopEmotions };
