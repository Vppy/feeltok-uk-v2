import { jsxDEV } from "react/jsx-dev-runtime";
import React, { useEffect, useState } from "react";
import { Check, ChevronRight, Clock, Pause, Play, SkipForward, Sparkles, Wind, X, ArrowRight } from "lucide-react";
import { abandonMindfulnessSession, apiErrorMessage, completeMindfulnessSession, getMindfulnessSessionsResult, startMindfulnessSession } from "../lib/api.js";
const acts = [["Breathing", 3, "Gentle", ["Settle in.", "Breathe in slowly through your nose.", "Exhale softly and let your shoulders fall."]], ["Gratitude Pause", 4, "Gentle", ["Notice one thing supporting you.", "Let yourself appreciate it.", "Carry that warmth into your next moment."]], ["Body Scan", 8, "Steady", ["Bring awareness to your feet.", "Travel upward, softening as you go.", "Rest in the feeling of your whole body."]], ["Intention Setting", 3, "Gentle", ["Take one easy breath.", "Ask what matters most today.", "Choose a small intention to carry."]], ["Reflective Journaling", 5, "Gentle", ["Take a moment to arrive.", "Write whatever feels true.", "Close with one kind thought for yourself."]]];
const clean = (s) => String(s).replace(/[<>]/g, "").slice(0, 1e3);
function streakDays(list) {
  let days = new Set(list.map((x) => new Date(x.date).toDateString())), d = /* @__PURE__ */ new Date(), n = 0;
  if (!days.has(d.toDateString())) d.setDate(d.getDate() - 1);
  while (days.has(d.toDateString())) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}
function Glyph() {
  return /* @__PURE__ */ jsxDEV("span", { className: "mind-glyph", children: /* @__PURE__ */ jsxDEV(Sparkles, { size: 19 }, void 0, false, {
    fileName: "<stdin>",
    lineNumber: 3,
    columnNumber: 347
  }, this) }, void 0, false, {
    fileName: "<stdin>",
    lineNumber: 3,
    columnNumber: 318
  }, this);
}
function go(p) {
  history.pushState({}, "", p);
  dispatchEvent(new PopStateEvent("popstate"));
}
function Mindfulness({ toast, name = "" }) {
  const [historyList, setHistory] = useState([]), [sessionTotal, setSessionTotal] = useState(0), [loading, setLoading] = useState(true), [err, setErr] = useState(""), [activity, setActivity] = useState(null), [sessionId, setSessionId] = useState(""), [left, setLeft] = useState(0), [paused, setPaused] = useState(false), [step, setStep] = useState(0), [done, setDone] = useState(false), [journal, setJournal] = useState(""), [points, setPoints] = useState(0), [saving, setSaving] = useState(false);
  const firstName = name.trim().split(/\s+/)[0];
  const refresh = async () => {
    setLoading(true);
    setErr("");
    const result = await getMindfulnessSessionsResult();
    if (result.error) {
      setErr(apiErrorMessage(result));
      setLoading(false);
      return;
    }
    setHistory(result.data?.sessions || []);
    setSessionTotal(result.data?.total || 0);
    setPoints(result.data?.points || 0);
    const active = result.data?.activeSession;
    if (active) {
      const selectedActivity = acts.find((item) => item[0] === active.activity);
      if (selectedActivity) {
        const elapsed = Math.floor((Date.now() - new Date(active.startedAt).getTime()) / 1000);
        const remaining = Math.max(0, active.minutes * 60 - elapsed);
        setActivity(selectedActivity);
        setSessionId(active.id);
        setLeft(remaining);
        setDone(remaining === 0);
        setPaused(false);
        setStep(0);
      }
    }
    setLoading(false);
  };
  useEffect(() => { refresh(); }, []);
  useEffect(() => {
    if (!activity || paused || done) return;
    let t = setInterval(() => setLeft((v) => {
      if (v <= 1) {
        setDone(true);
        return 0;
      }
      return v - 1;
    }), 1e3);
    return () => clearInterval(t);
  }, [activity, paused, done]);
  const start = async (a) => {
    if (saving) return;
    setSaving(true);
    const result = await startMindfulnessSession(a[0]);
    setSaving(false);
    if (result.error) {
      toast?.(apiErrorMessage(result));
      return;
    }
    const session = result.data?.session;
    if (!session?.id || session.activity !== a[0]) {
      toast?.("Could not start this mindfulness session.");
      return;
    }
    const elapsed = Math.floor((Date.now() - new Date(session.startedAt).getTime()) / 1000);
    const remaining = Math.max(0, session.minutes * 60 - elapsed);
    setSessionId(session.id);
    setActivity(a);
    setLeft(remaining);
    setPaused(false);
    setDone(remaining === 0);
    setStep(0);
    setJournal("");
  };
  const close = () => {
    if (saving) return;
    const activeSessionId = sessionId;
    setSessionId("");
    setActivity(null);
    setDone(false);
    if (activeSessionId) {
      abandonMindfulnessSession(activeSessionId).then((result) => {
        if (result.error) toast?.(apiErrorMessage(result));
      });
    }
  };
  const skip = () => setStep((current) => (current + 1) % 3);
  const complete = async () => {
    if (saving || !sessionId) return false;
    setSaving(true);
    const result = await completeMindfulnessSession(sessionId);
    setSaving(false);
    if (result.error) {
      toast?.(apiErrorMessage(result));
      return false;
    }
    setHistory((previous) => [result.data.session, ...previous].slice(0, 100));
    setSessionTotal(result.data.total);
    setPoints(result.data.points);
    setSessionId("");
    setActivity(null);
    setDone(false);
    toast?.("Activity complete \xB7 +10 points");
    return true;
  };
  const streak = streakDays(historyList);
  const phase = left % 8 < 4 ? "Inhale" : "Exhale";
  return /* @__PURE__ */ jsxDEV("div", { className: "feature-page mindfulness-page", children: [
    /* @__PURE__ */ jsxDEV("section", { className: "feature-hero ink-hero", children: [
      /* @__PURE__ */ jsxDEV("div", { children: [
        /* @__PURE__ */ jsxDEV("span", { className: "eyebrow", children: "A softer moment for you" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 103
        }, this),
        /* @__PURE__ */ jsxDEV("h1", { className: "serif", children: firstName ? `Good morning, ${firstName}.` : "Good morning." }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 159
        }, this),
        /* @__PURE__ */ jsxDEV("p", { children: "Come back to yourself, one small pause at a time." }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 205
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 5,
        columnNumber: 98
      }, this),
      /* @__PURE__ */ jsxDEV(Glyph, {}, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 5,
        columnNumber: 267
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 5,
      columnNumber: 55
    }, this),
    /* @__PURE__ */ jsxDEV("section", { className: "daily-prompt glass", children: [
      /* @__PURE__ */ jsxDEV("span", { className: "eyebrow", children: "Today\u2019s mindfulness prompt" }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 5,
        columnNumber: 325
      }, this),
      /* @__PURE__ */ jsxDEV("p", { className: "serif", children: "\u201CWhat can you set down for just one breath?\u201D" }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 5,
        columnNumber: 384
      }, this),
      /* @__PURE__ */ jsxDEV("span", { className: "muted small", children: "A little space is enough." }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 5,
        columnNumber: 453
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 5,
      columnNumber: 285
    }, this),
    /* @__PURE__ */ jsxDEV("div", { className: "section-heading", children: [
      /* @__PURE__ */ jsxDEV("div", { children: [
        /* @__PURE__ */ jsxDEV("span", { className: "eyebrow", children: "Choose your pause" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 563
        }, this),
        /* @__PURE__ */ jsxDEV("h2", { className: "serif", children: "Activity library" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 613
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 5,
        columnNumber: 558
      }, this),
      /* @__PURE__ */ jsxDEV("div", { className: "streak-chip", children: [
        "\u2726 ",
        /* @__PURE__ */ jsxDEV("b", { children: [
          streak,
          " day",
          streak === 1 ? "" : "s"
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 693
        }, this),
        /* @__PURE__ */ jsxDEV("small", { children: " streak" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 731
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 5,
        columnNumber: 662
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 5,
      columnNumber: 525
    }, this),
    loading ? /* @__PURE__ */ jsxDEV("div", { className: "activity-library", children: acts.map((a) => /* @__PURE__ */ jsxDEV("div", { className: "activity-skeleton neu-raised" }, a[0], false, {
      fileName: "<stdin>",
      lineNumber: 5,
      columnNumber: 821
    }, this)) }, void 0, false, {
      fileName: "<stdin>",
      lineNumber: 5,
      columnNumber: 774
    }, this) : err ? /* @__PURE__ */ jsxDEV("div", { className: "empty-card neu-raised", children: [
      /* @__PURE__ */ jsxDEV("b", { children: err || "We couldn\u2019t load your activities." }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 5,
        columnNumber: 931
      }, this),
      /* @__PURE__ */ jsxDEV("button", { className: "btn btn-primary", onClick: refresh, children: "Try again" }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 5,
        columnNumber: 971
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 5,
      columnNumber: 892
    }, this) : /* @__PURE__ */ jsxDEV("div", { className: "activity-library", children: acts.map((a) => /* @__PURE__ */ jsxDEV("button", { className: "activity-tile neu-raised", onClick: () => start(a), children: [
      /* @__PURE__ */ jsxDEV("span", { className: "activity-tile-top", children: [
        /* @__PURE__ */ jsxDEV(Glyph, {}, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 1354
        }, this),
        /* @__PURE__ */ jsxDEV(ChevronRight, {}, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 1362
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 5,
        columnNumber: 1318
      }, this),
      /* @__PURE__ */ jsxDEV("b", { children: a[0] }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 5,
        columnNumber: 1384
      }, this),
      /* @__PURE__ */ jsxDEV("span", { className: "tile-meta", children: [
        /* @__PURE__ */ jsxDEV(Clock, { size: 13 }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 1425
        }, this),
        a[1],
        " min ",
        /* @__PURE__ */ jsxDEV("i", {}, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 1454
        }, this),
        " ",
        a[2]
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 5,
        columnNumber: 1397
      }, this)
    ] }, a[0], true, {
      fileName: "<stdin>",
      lineNumber: 5,
      columnNumber: 1239
    }, this)) }, void 0, false, {
      fileName: "<stdin>",
      lineNumber: 5,
      columnNumber: 1192
    }, this),
    /* @__PURE__ */ jsxDEV("div", { className: "mind-stats", children: [
      /* @__PURE__ */ jsxDEV("section", { className: "mind-stat neu-raised", children: [
        /* @__PURE__ */ jsxDEV("span", { className: "eyebrow", children: "Your emotions index" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 1560
        }, this),
        /* @__PURE__ */ jsxDEV("div", { className: "stat-number", children: [
          Math.min(100, 74 + points),
          /* @__PURE__ */ jsxDEV("small", { children: "/100" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 5,
            columnNumber: 1666
          }, this),
          /* @__PURE__ */ jsxDEV("span", { className: "points-pop", children: [
            "+",
            points ? 10 : 0
          ] }, points, true, {
            fileName: "<stdin>",
            lineNumber: 5,
            columnNumber: 1685
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 1612
        }, this),
        /* @__PURE__ */ jsxDEV("span", { className: "muted small", children: "Grows with every mindful moment" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 1754
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 5,
        columnNumber: 1518
      }, this),
      /* @__PURE__ */ jsxDEV("section", { className: "mind-stat neu-raised", children: [
        /* @__PURE__ */ jsxDEV("span", { className: "eyebrow", children: "Weekly practice" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 1874
        }, this),
        /* @__PURE__ */ jsxDEV("div", { className: "week-dots", children: ["M", "T", "W", "T", "F", "S", "S"].map((d, i) => {
          let now = /* @__PURE__ */ new Date(), start2 = new Date(now);
          start2.setDate(now.getDate() - (now.getDay() + 6) % 7);
          let day = new Date(start2);
          day.setDate(start2.getDate() + i);
          let active = historyList.some((h) => new Date(h.date).toDateString() === day.toDateString());
          return /* @__PURE__ */ jsxDEV("span", { className: active ? "active" : "", children: d }, i, false, {
            fileName: "<stdin>",
            lineNumber: 5,
            columnNumber: 2226
          }, this);
        }) }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 1922
        }, this),
        /* @__PURE__ */ jsxDEV("span", { className: "muted small", children: "A gentle rhythm, your way" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 2290
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 5,
        columnNumber: 1832
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 5,
      columnNumber: 1490
    }, this),
    /* @__PURE__ */ jsxDEV("section", { className: "history-section", children: [
      /* @__PURE__ */ jsxDEV("div", { className: "section-heading", children: [
        /* @__PURE__ */ jsxDEV("div", { children: [
          /* @__PURE__ */ jsxDEV("span", { className: "eyebrow", children: "Your practice" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 5,
            columnNumber: 2443
          }, this),
          /* @__PURE__ */ jsxDEV("h2", { className: "serif", children: "Past sessions" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 5,
            columnNumber: 2489
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 2438
        }, this),
        /* @__PURE__ */ jsxDEV("span", { className: "pill neu-inset", children: [
          sessionTotal,
          " completed"
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 2535
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 5,
        columnNumber: 2405
      }, this),
      loading ? /* @__PURE__ */ jsxDEV("div", { className: "history-skeleton neu-raised" }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 5,
        columnNumber: 2620
      }, this) : historyList.length === 0 ? /* @__PURE__ */ jsxDEV("div", { className: "empty-card neu-raised", children: [
        /* @__PURE__ */ jsxDEV("div", { className: "empty-icon", children: /* @__PURE__ */ jsxDEV(Wind, {}, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 2757
        }, this) }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 2729
        }, this),
        /* @__PURE__ */ jsxDEV("b", { children: "Your first pause is waiting." }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 2770
        }, this),
        /* @__PURE__ */ jsxDEV("span", { className: "muted", children: "Completed sessions will find a home here." }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 2805
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 5,
        columnNumber: 2690
      }, this) : /* @__PURE__ */ jsxDEV("div", { className: "history-list", children: historyList.slice(0, 8).map((h, i) => /* @__PURE__ */ jsxDEV("article", { className: "history-row neu-raised", children: [
        /* @__PURE__ */ jsxDEV(Glyph, {}, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 3001
        }, this),
        /* @__PURE__ */ jsxDEV("div", { children: [
          /* @__PURE__ */ jsxDEV("b", { children: h.name }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 5,
            columnNumber: 3014
          }, this),
          /* @__PURE__ */ jsxDEV("small", { children: [
            new Date(h.date).toLocaleDateString(),
            " \xB7 ",
            h.minutes,
            " min"
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 5,
            columnNumber: 3029
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 3009
        }, this),
        /* @__PURE__ */ jsxDEV("span", { className: "done-tag", children: [
          /* @__PURE__ */ jsxDEV(Check, { size: 13 }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 5,
            columnNumber: 3134
          }, this),
          " Done"
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 3107
        }, this)
      ] }, i, true, {
        fileName: "<stdin>",
        lineNumber: 5,
        columnNumber: 2949
      }, this)) }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 5,
        columnNumber: 2884
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 5,
      columnNumber: 2368
    }, this),
    activity && /* @__PURE__ */ jsxDEV("div", { className: "session-overlay", role: "dialog", "aria-modal": "true", "aria-label": activity[0], children: [
      /* @__PURE__ */ jsxDEV("button", { className: "session-close icon-btn", "aria-label": "Close", disabled: saving, onClick: close, children: /* @__PURE__ */ jsxDEV(X, {}, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 5,
        columnNumber: 3372
      }, this) }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 5,
        columnNumber: 3294
      }, this),
      done ? /* @__PURE__ */ jsxDEV("div", { className: "completion-card", children: [
        /* @__PURE__ */ jsxDEV("div", { className: "petal-burst", children: "\u2726\u3000\u273F\u3000\u2727\u3000\u274B\u3000\u2726" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 3424
        }, this),
        /* @__PURE__ */ jsxDEV(Glyph, {}, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 3468
        }, this),
        /* @__PURE__ */ jsxDEV("span", { className: "eyebrow", children: "A moment well spent" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 3476
        }, this),
        /* @__PURE__ */ jsxDEV("h2", { className: "serif", children: "You showed up for yourself." }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 3528
        }, this),
        /* @__PURE__ */ jsxDEV("p", { className: "muted", children: "That\u2019s something worth celebrating." }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 3582
        }, this),
        activity[0] === "Reflective Journaling" && journal && /* @__PURE__ */ jsxDEV("blockquote", { children: clean(journal) }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 3691
        }, this),
        /* @__PURE__ */ jsxDEV("button", { className: "btn btn-primary", disabled: saving, onClick: complete, children: saving ? "Saving\u2026" : [
          "Mark as complete ",
          /* @__PURE__ */ jsxDEV(Check, { size: 16 }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 5,
            columnNumber: 3805
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 3733
        }, this),
        /* @__PURE__ */ jsxDEV("button", { className: "text-link", disabled: saving, onClick: async () => {
          if (await complete()) go("/dashboard");
        }, children: [
          "Send a feeling to someone ",
          /* @__PURE__ */ jsxDEV(ArrowRight, { size: 15 }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 5,
            columnNumber: 3951
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 3832
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 5,
        columnNumber: 3391
      }, this) : /* @__PURE__ */ jsxDEV("div", { className: "session-content", children: [
        /* @__PURE__ */ jsxDEV("span", { className: "eyebrow", children: activity[0] }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 4023
        }, this),
        /* @__PURE__ */ jsxDEV("h2", { className: "serif", children: "Take this moment at your own pace." }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 4069
        }, this),
        /* @__PURE__ */ jsxDEV("div", { className: "session-progress", children: [
          /* @__PURE__ */ jsxDEV("svg", { viewBox: "0 0 100 100", children: [
            /* @__PURE__ */ jsxDEV("circle", { cx: "50", cy: "50", r: "44" }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 5,
              columnNumber: 4191
            }, this),
            /* @__PURE__ */ jsxDEV("circle", { className: "progress", cx: "50", cy: "50", r: "44", style: { strokeDashoffset: 276 * (left / (activity[1] * 60)) } }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 5,
              columnNumber: 4223
            }, this)
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 5,
            columnNumber: 4164
          }, this),
          /* @__PURE__ */ jsxDEV("div", { children: [
            /* @__PURE__ */ jsxDEV("b", { children: [
              String(Math.floor(left / 60)).padStart(2, "0"),
              ":",
              String(left % 60).padStart(2, "0")
            ] }, void 0, true, {
              fileName: "<stdin>",
              lineNumber: 5,
              columnNumber: 4342
            }, this),
            /* @__PURE__ */ jsxDEV("small", { children: "remaining" }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 5,
              columnNumber: 4428
            }, this)
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 5,
            columnNumber: 4337
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 4130
        }, this),
        /* @__PURE__ */ jsxDEV("div", { className: "breath-orb " + (phase === "Inhale" ? "inhale" : "exhale"), children: /* @__PURE__ */ jsxDEV("div", { className: "breath-orb-core", children: [
          /* @__PURE__ */ jsxDEV("span", { children: phase }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 5,
            columnNumber: 4565
          }, this),
          /* @__PURE__ */ jsxDEV("small", { children: "with ease" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 5,
            columnNumber: 4585
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 4532
        }, this) }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 4464
        }, this),
        /* @__PURE__ */ jsxDEV("p", { className: "session-step", children: activity[3][step] }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 4621
        }, this),
        activity[0] === "Reflective Journaling" && /* @__PURE__ */ jsxDEV("textarea", { className: "input journal-input", "aria-label": "Journal entry", maxLength: 1e3, value: journal, onChange: (e) => setJournal(clean(e.target.value)), placeholder: "Let the words arrive\u2026" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 4712
        }, this),
        /* @__PURE__ */ jsxDEV("div", { className: "session-controls", children: [
          /* @__PURE__ */ jsxDEV("button", { className: "icon-btn", "aria-label": paused ? "Resume" : "Pause", onClick: () => setPaused(!paused), children: paused ? /* @__PURE__ */ jsxDEV(Play, {}, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 5,
            columnNumber: 5041
          }, this) : /* @__PURE__ */ jsxDEV(Pause, {}, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 5,
            columnNumber: 5049
          }, this) }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 5,
            columnNumber: 4934
          }, this),
          /* @__PURE__ */ jsxDEV("button", { className: "btn btn-soft", onClick: skip, children: [
            "Skip step ",
            /* @__PURE__ */ jsxDEV(SkipForward, { size: 15 }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 5,
              columnNumber: 5125
            }, this)
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 5,
            columnNumber: 5067
          }, this),
          /* @__PURE__ */ jsxDEV("span", { children: [
            step + 1,
            " / 3"
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 5,
            columnNumber: 5158
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 4900
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 5,
        columnNumber: 3990
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 5,
      columnNumber: 3204
    }, this)
  ] }, void 0, true, {
    fileName: "<stdin>",
    lineNumber: 5,
    columnNumber: 8
  }, this);
}
export {
  Mindfulness as default
};
