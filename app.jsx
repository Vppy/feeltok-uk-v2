import { Fragment, jsxDEV } from "react/jsx-dev-runtime";
import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Activity, ArrowLeft, ArrowRight, Bell, CalendarDays, Check, CheckCheck, ChevronDown, ChevronRight, Copy, Heart, Home, Image, Lock, Mail, MessageCircle, MoreHorizontal, Plus, Send, Settings, Shield, Smile, Star, Sun, User, Users, Wind, X, Eye, EyeOff, Gift, Link2, HandHeart, RotateCw, Trash2, Download, Sparkles } from "lucide-react";
import { apiRequest, assetUrl, getAuthenticatedUserResult, sendFeeling } from "./lib/api.ts";
import Mindfulness from "./components/mindfulness.jsx";
import Calendar from "./components/calendar.jsx";
import Notifications, { NotificationBell } from "./components/notifications.jsx";
import { AdminDashboard, AdminActivities } from "./components/admin.jsx";
import SocialTimeline from "./components/timeline.jsx";
import FeatureChat from "./components/chat-system.jsx";
import SocialDashboard from "./components/social-dashboard.jsx";
import ProfilePage from "./components/profile-page.jsx";
import SettingsPage from "./components/settings-page.jsx";
import Avatar from "./components/avatar.jsx";
const emotions = [{ name: "Love", key: "love", icon: Heart, desc: "Let someone know they matter." }, { name: "Gratitude", key: "gratitude", icon: Sun, desc: "Notice the good, and say it." }, { name: "Apology", key: "apology", icon: Wind, desc: "Make room for a softer start." }, { name: "Appreciation", key: "appreciation", icon: Star, desc: "Celebrate the little things." }, { name: "Mindfulness", key: "mindfulness", icon: Sparkles, desc: "Pause, breathe, be here." }, { name: "Thank You", key: "thanks", icon: HandHeart, desc: "Send a little warmth back." }], nav = [["/dashboard", "Home", Home], ["/timeline", "Timeline", Activity], ["/chat", "Messages", MessageCircle], ["/mindfulness", "Mindfulness", Wind], ["/calendar", "Calendar", CalendarDays], ["/invite", "Invite a friend", Users], ["/profile", "My profile", User]];
function go(p) {
  history.pushState({}, "", p);
  dispatchEvent(new Event("popstate"));
  scrollTo(0, 0);
}
function link(e) {
  e.preventDefault();
  go(e.currentTarget.pathname + e.currentTarget.search);
}
function Glyph({ name, size = 22 }) {
  let x = emotions.find((e) => e.name === name || e.key === name) || emotions[0], I = x.icon;
  return /* @__PURE__ */ jsxDEV("span", { className: "glyph " + x.key, children: /* @__PURE__ */ jsxDEV(I, { size }, void 0, false, {
    fileName: "<stdin>",
    lineNumber: 3,
    columnNumber: 327
  }, this) }, void 0, false, {
    fileName: "<stdin>",
    lineNumber: 3,
    columnNumber: 294
  }, this);
}
function Brand() {
  return /* @__PURE__ */ jsxDEV("a", { className: "brand", href: "/", onClick: link, children: [
    /* @__PURE__ */ jsxDEV("span", { className: "brand-mark", children: "f" }, void 0, false, {
      fileName: "<stdin>",
      lineNumber: 3,
      columnNumber: 420
    }, this),
    " feeltok"
  ] }, void 0, true, {
    fileName: "<stdin>",
    lineNumber: 3,
    columnNumber: 375
  }, this);
}
function Btn({ children, onClick, kind = "soft", icon: I, ...p }) {
  return /* @__PURE__ */ jsxDEV("button", { className: "btn btn-" + kind, onClick, ...p, children: [
    I && /* @__PURE__ */ jsxDEV(I, { size: 16 }, void 0, false, {
      fileName: "<stdin>",
      lineNumber: 3,
      columnNumber: 599
    }, this),
    children
  ] }, void 0, true, {
    fileName: "<stdin>",
    lineNumber: 3,
    columnNumber: 534
  }, this);
}
function Card({ children, className = "", ...p }) {
  return /* @__PURE__ */ jsxDEV("section", { className: "card neu-raised " + className, ...p, children }, void 0, false, {
    fileName: "<stdin>",
    lineNumber: 3,
    columnNumber: 686
  }, this);
}
function Toast({ text, close }) {
  useEffect(() => {
    let t = setTimeout(close, 2500);
    return () => clearTimeout(t);
  }, []);
  return /* @__PURE__ */ jsxDEV("div", { className: "toast", role: "status", children: text }, void 0, false, {
    fileName: "<stdin>",
    lineNumber: 3,
    columnNumber: 1053
  }, this);
}
function Orb({ className = "" }) {
  let ref = useRef(null);
  useEffect(() => {
    let cleanup;
    import("./components/three/scene.js").then(({ mountOrbScene }) => import("three").then((T) => cleanup = mountOrbScene(ref.current, T, { reduced: matchMedia("(prefers-reduced-motion: reduce)").matches }))).catch(() => {
    });
    return () => cleanup?.();
  }, []);
  return /* @__PURE__ */ jsxDEV("div", { ref, className: "orb-scene " + className, children: /* @__PURE__ */ jsxDEV("div", { className: "orb-fallback" }, void 0, false, {
    fileName: "<stdin>",
    lineNumber: 4,
    columnNumber: 366
  }, this) }, void 0, false, {
    fileName: "<stdin>",
    lineNumber: 4,
    columnNumber: 316
  }, this);
}
function Landing() {
  useEffect(() => {
    let io = new IntersectionObserver((es) => es.forEach((x) => {
      if (x.isIntersecting) {
        x.target.classList.add("revealed");
        io.unobserve(x.target);
      }
    }), { threshold: 0.1 });
    document.querySelectorAll(".reveal").forEach((x) => io.observe(x));
    return () => io.disconnect();
  }, []);
  return /* @__PURE__ */ jsxDEV(Fragment, { children: [
    /* @__PURE__ */ jsxDEV("header", { className: "topnav glass", children: [
      /* @__PURE__ */ jsxDEV(Brand, {}, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 5,
        columnNumber: 320
      }, this),
      /* @__PURE__ */ jsxDEV("nav", { className: "navlinks", children: [
        /* @__PURE__ */ jsxDEV("a", { href: "#how", children: "How it works" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 354
        }, this),
        /* @__PURE__ */ jsxDEV("a", { href: "#six", children: "The Hi Six" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 385
        }, this),
        /* @__PURE__ */ jsxDEV("a", { href: "/auth", onClick: link, children: "Login" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 414
        }, this),
        /* @__PURE__ */ jsxDEV("a", { href: "/auth?join=1", className: "btn btn-primary", onClick: (e) => {
          e.preventDefault();
          go("/auth?join=1");
        }, children: [
          "Get started ",
          /* @__PURE__ */ jsxDEV(ArrowRight, { size: 15 }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 5,
            columnNumber: 576
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 454
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 5,
        columnNumber: 328
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 5,
      columnNumber: 287
    }, this),
    /* @__PURE__ */ jsxDEV("main", { children: [
      /* @__PURE__ */ jsxDEV("section", { className: "hero", children: [
        /* @__PURE__ */ jsxDEV("div", { className: "hero-copy", children: [
          /* @__PURE__ */ jsxDEV("span", { className: "eyebrow orange", children: "A little more human, every day" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 5,
            columnNumber: 677
          }, this),
          /* @__PURE__ */ jsxDEV("h1", { className: "serif", children: [
            "Make room",
            /* @__PURE__ */ jsxDEV("br", {}, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 5,
              columnNumber: 778
            }, this),
            "for ",
            /* @__PURE__ */ jsxDEV("span", { className: "orange", children: "feeling." }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 5,
              columnNumber: 787
            }, this)
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 5,
            columnNumber: 747
          }, this),
          /* @__PURE__ */ jsxDEV("p", { children: "Small moments of honesty can bring us closer. FeelTok makes it easier to send one." }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 5,
            columnNumber: 832
          }, this),
          /* @__PURE__ */ jsxDEV("div", { className: "hero-cta", children: [
            /* @__PURE__ */ jsxDEV(Btn, { kind: "primary", icon: ArrowRight, onClick: () => go("/auth?join=1"), children: "Get started" }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 5,
              columnNumber: 947
            }, this),
            /* @__PURE__ */ jsxDEV("a", { className: "btn btn-soft", href: "#how", children: [
              "Learn more ",
              /* @__PURE__ */ jsxDEV(ArrowRight, { size: 15 }, void 0, false, {
                fileName: "<stdin>",
                lineNumber: 5,
                columnNumber: 1097
              }, this)
            ] }, void 0, true, {
              fileName: "<stdin>",
              lineNumber: 5,
              columnNumber: 1046
            }, this)
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 5,
            columnNumber: 921
          }, this),
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 650
        }, this),
        /* @__PURE__ */ jsxDEV(Orb, { className: "hero-scene" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 1211
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 5,
        columnNumber: 624
      }, this),
      /* @__PURE__ */ jsxDEV("section", { className: "landing-section reveal", children: /* @__PURE__ */ jsxDEV("div", { className: "problem", children: [
        /* @__PURE__ */ jsxDEV("div", { children: [
          /* @__PURE__ */ jsxDEV("span", { className: "eyebrow orange", children: "A quieter kind of connection" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 5,
            columnNumber: 1324
          }, this),
          /* @__PURE__ */ jsxDEV("h2", { className: "section-title serif", style: { marginTop: 14 }, children: [
            "We\u2019re together",
            /* @__PURE__ */ jsxDEV("br", {}, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 5,
              columnNumber: 1465
            }, this),
            "all the time.",
            /* @__PURE__ */ jsxDEV("br", {}, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 5,
              columnNumber: 1483
            }, this),
            /* @__PURE__ */ jsxDEV("span", { className: "orange", children: "And still," }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 5,
              columnNumber: 1488
            }, this),
            " a little far."
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 5,
            columnNumber: 1392
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 1319
        }, this),
        /* @__PURE__ */ jsxDEV("p", { className: "problem-quote", children: "A message doesn\u2019t have to be clever or perfectly timed. Sometimes the kindest thing is simply saying what\u2019s already in your heart." }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 1555
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 5,
        columnNumber: 1294
      }, this) }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 5,
        columnNumber: 1250
      }, this),
      /* @__PURE__ */ jsxDEV("section", { className: "landing-section reveal", id: "six", children: [
        /* @__PURE__ */ jsxDEV("div", { className: "eyebrow orange", children: "The Hi Six" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 1787
        }, this),
        /* @__PURE__ */ jsxDEV("h2", { className: "section-title serif", style: { marginTop: 10 }, children: "Six ways to reach out." }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 1835
        }, this),
        /* @__PURE__ */ jsxDEV("div", { className: "six-grid", children: emotions.map((x) => /* @__PURE__ */ jsxDEV("article", { className: "six-card neu-raised", children: [
          /* @__PURE__ */ jsxDEV(Glyph, { name: x.name }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 5,
            columnNumber: 2017
          }, this),
          /* @__PURE__ */ jsxDEV("h3", { children: x.name }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 5,
            columnNumber: 2039
          }, this),
          /* @__PURE__ */ jsxDEV("p", { children: x.desc }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 5,
            columnNumber: 2056
          }, this)
        ] }, x.key, true, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 1964
        }, this)) }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 1921
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 5,
        columnNumber: 1734
      }, this),
      /* @__PURE__ */ jsxDEV("section", { className: "landing-section reveal", id: "how", children: [
        /* @__PURE__ */ jsxDEV("div", { className: "eyebrow orange", children: "How it works" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 2152
        }, this),
        /* @__PURE__ */ jsxDEV("h2", { className: "section-title serif", style: { marginTop: 10 }, children: "A small thing. A real thing." }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 2202
        }, this),
        /* @__PURE__ */ jsxDEV("div", { className: "steps", children: [["01", "Get invited", "Join through someone who knows you. FeelTok grows through trust."], ["02", "Send a feeling", "Choose one of the Hi Six and put your own words around it."], ["03", "Watch your happiness grow", "Each moment adds to your personal Emotions Index."]].map((x) => /* @__PURE__ */ jsxDEV("article", { className: "step neu-raised", children: [
          /* @__PURE__ */ jsxDEV("div", { className: "step-num", children: x[0] }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 5,
            columnNumber: 2635
          }, this),
          /* @__PURE__ */ jsxDEV("h3", { children: x[1] }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 5,
            columnNumber: 2673
          }, this),
          /* @__PURE__ */ jsxDEV("p", { className: "muted", children: x[2] }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 5,
            columnNumber: 2688
          }, this)
        ] }, x[0], true, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 2587
        }, this)) }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 2294
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 5,
        columnNumber: 2099
      }, this),
      /* @__PURE__ */ jsxDEV("section", { className: "landing-section reveal", children: [
        /* @__PURE__ */ jsxDEV("div", { className: "eyebrow orange", children: "A reflection, not a scorecard" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 2791
        }, this),
        /* @__PURE__ */ jsxDEV("h2", { className: "section-title serif", style: { marginTop: 10 }, children: "Your feelings, made visible." }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 2858
        }, this),
        /* @__PURE__ */ jsxDEV("div", { className: "preview-grid", children: [
          /* @__PURE__ */ jsxDEV(Card, { className: "preview-card", children: /* @__PURE__ */ jsxDEV("div", { className: "between", children: [
            /* @__PURE__ */ jsxDEV("div", { children: [
              /* @__PURE__ */ jsxDEV("div", { className: "eyebrow", children: "Your Emotions Index" }, void 0, false, {
                fileName: "<stdin>",
                lineNumber: 5,
                columnNumber: 3041
              }, this),
              /* @__PURE__ */ jsxDEV("h3", { className: "serif", style: { fontSize: 30, margin: "10px 0" }, children: "A little brighter" }, void 0, false, {
                fileName: "<stdin>",
                lineNumber: 5,
                columnNumber: 3091
              }, this),
              /* @__PURE__ */ jsxDEV("span", { className: "muted small", children: "A reflection of the care you share." }, void 0, false, {
                fileName: "<stdin>",
                lineNumber: 5,
                columnNumber: 3173
              }, this)
            ] }, void 0, true, {
              fileName: "<stdin>",
              lineNumber: 5,
              columnNumber: 3036
            }, this),
            /* @__PURE__ */ jsxDEV(Ring, { value: "74" }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 5,
              columnNumber: 3251
            }, this)
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 5,
            columnNumber: 3011
          }, this) }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 5,
            columnNumber: 2980
          }, this),
          /* @__PURE__ */ jsxDEV(Card, { className: "preview-card", children: [
            /* @__PURE__ */ jsxDEV("div", { className: "eyebrow", children: "Happiness calendar" }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 5,
              columnNumber: 3313
            }, this),
            /* @__PURE__ */ jsxDEV("h3", { className: "serif", style: { fontSize: 26, margin: "9px 0" }, children: "A month of moments" }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 5,
              columnNumber: 3362
            }, this),
            /* @__PURE__ */ jsxDEV("div", { className: "row", style: { marginTop: 25 }, children: emotions.map((x) => /* @__PURE__ */ jsxDEV(Glyph, { name: x.key, size: 15 }, x.key, false, {
              fileName: "<stdin>",
              lineNumber: 5,
              columnNumber: 3505
            }, this)) }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 5,
              columnNumber: 3444
            }, this),
            /* @__PURE__ */ jsxDEV("p", { className: "muted small", children: "Little reminders of the times you reached out." }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 5,
              columnNumber: 3556
            }, this)
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 5,
            columnNumber: 3282
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 2950
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 5,
        columnNumber: 2747
      }, this),
      /* @__PURE__ */ jsxDEV("section", { className: "landing-section reveal", children: /* @__PURE__ */ jsxDEV("div", { className: "trust", children: [
        /* @__PURE__ */ jsxDEV("div", { children: [
          /* @__PURE__ */ jsxDEV("div", { className: "eyebrow orange", children: "Made to feel safe" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 5,
            columnNumber: 3728
          }, this),
          /* @__PURE__ */ jsxDEV("h2", { className: "section-title serif", style: { marginTop: 10 }, children: [
            "A softer corner",
            /* @__PURE__ */ jsxDEV("br", {}, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 5,
              columnNumber: 3857
            }, this),
            "of the internet."
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 5,
            columnNumber: 3783
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 3723
        }, this),
        /* @__PURE__ */ jsxDEV("div", { className: "trust-points", children: [[Shield, "Invite-only, by design"], [Heart, "No likes. No negativity."], [Lock, "Your moments stay yours."]].map(([I, t]) => /* @__PURE__ */ jsxDEV("div", { className: "trust-line", children: [
          /* @__PURE__ */ jsxDEV("span", { className: "glyph mindfulness", children: /* @__PURE__ */ jsxDEV(I, { size: 19 }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 5,
            columnNumber: 4110
          }, this) }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 5,
            columnNumber: 4074
          }, this),
          /* @__PURE__ */ jsxDEV("strong", { children: t }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 5,
            columnNumber: 4131
          }, this)
        ] }, t, true, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 4038
        }, this)) }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 3889
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 5,
        columnNumber: 3700
      }, this) }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 5,
        columnNumber: 3656
      }, this),
      /* @__PURE__ */ jsxDEV("section", { className: "cta-band", children: [
        /* @__PURE__ */ jsxDEV("div", { className: "eyebrow", style: { color: "#D6B294" }, children: "Feel the need. Knead the feel." }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 4211
        }, this),
        /* @__PURE__ */ jsxDEV("h2", { className: "serif", children: [
          "Make a little room",
          /* @__PURE__ */ jsxDEV("br", {}, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 5,
            columnNumber: 4338
          }, this),
          "for connection."
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 4298
        }, this),
        /* @__PURE__ */ jsxDEV(Btn, { kind: "primary", icon: ArrowRight, onClick: () => go("/auth?join=1"), children: "Get started" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 5,
          columnNumber: 4363
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 5,
        columnNumber: 4181
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 5,
      columnNumber: 618
    }, this),
    /* @__PURE__ */ jsxDEV("footer", { className: "footer", children: [
      /* @__PURE__ */ jsxDEV(Brand, {}, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 5,
        columnNumber: 4501
      }, this),
      /* @__PURE__ */ jsxDEV("span", { children: "\xA9 FeelTok \xB7 A private place to feel closer." }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 5,
        columnNumber: 4509
      }, this),
      /* @__PURE__ */ jsxDEV("span", { children: "Invite-only, always." }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 5,
        columnNumber: 4565
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 5,
      columnNumber: 4474
    }, this)
  ] }, void 0, true, {
    fileName: "<stdin>",
    lineNumber: 5,
    columnNumber: 285
  }, this);
}
function Ring({ value = "74" }) {
  return /* @__PURE__ */ jsxDEV("span", { className: "ring", children: [
    /* @__PURE__ */ jsxDEV("svg", { viewBox: "0 0 120 120", children: [
      /* @__PURE__ */ jsxDEV("circle", { className: "track", cx: "60", cy: "60", r: "50" }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 6,
        columnNumber: 86
      }, this),
      /* @__PURE__ */ jsxDEV("circle", { className: "progress", cx: "60", cy: "60", r: "50" }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 6,
        columnNumber: 136
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 6,
      columnNumber: 59
    }, this),
    /* @__PURE__ */ jsxDEV("span", { className: "ring-value", children: [
      /* @__PURE__ */ jsxDEV("strong", { children: value }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 6,
        columnNumber: 224
      }, this),
      /* @__PURE__ */ jsxDEV("small", { children: "index" }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 6,
        columnNumber: 248
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 6,
      columnNumber: 195
    }, this)
  ] }, void 0, true, {
    fileName: "<stdin>",
    lineNumber: 6,
    columnNumber: 36
  }, this);
}
function Shell({ path, account, accountLoading, accountError, children }) {
  return /* @__PURE__ */ jsxDEV("div", { className: "shell", children: [
    /* @__PURE__ */ jsxDEV("aside", { className: "sidebar neu-raised", children: [
      /* @__PURE__ */ jsxDEV("div", { className: "side-brand", children: /* @__PURE__ */ jsxDEV(Brand, {}, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 7,
        columnNumber: 129
      }, this) }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 7,
        columnNumber: 101
      }, this),
      /* @__PURE__ */ jsxDEV("nav", { className: "side-nav", children: nav.map(([href, label, I]) => /* @__PURE__ */ jsxDEV("a", { href, className: "side-link " + (path === href ? "active" : ""), onClick: link, children: [
        /* @__PURE__ */ jsxDEV(I, {}, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 7,
          columnNumber: 288
        }, this),
        label,
        href === "/chat" && /* @__PURE__ */ jsxDEV("span", { className: "pill", style: { marginLeft: "auto", background: "#D6B294" }, children: "2" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 7,
          columnNumber: 316
        }, this)
      ] }, href, true, {
        fileName: "<stdin>",
        lineNumber: 7,
        columnNumber: 196
      }, this)) }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 7,
        columnNumber: 143
      }, this),
      /* @__PURE__ */ jsxDEV("div", { className: "side-bottom", children: [
        /* @__PURE__ */ jsxDEV("a", { className: "side-link", href: "/notifications", onClick: link, children: [
          /* @__PURE__ */ jsxDEV(Bell, {}, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 7,
            columnNumber: 500
          }, this),
          "Notifications"
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 7,
          columnNumber: 438
        }, this),
        /* @__PURE__ */ jsxDEV("a", { className: "side-link", href: "/settings", onClick: link, children: [
          /* @__PURE__ */ jsxDEV(Settings, {}, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 7,
            columnNumber: 580
          }, this),
          "Settings"
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 7,
          columnNumber: 524
        }, this),
        /* @__PURE__ */ jsxDEV("div", { className: "row", style: { padding: "15px 10px 0", borderTop: "1px solid rgba(42,26,29,.08)", marginTop: 10 }, children: [
          /* @__PURE__ */ jsxDEV(Avatar, { name: account?.name || "", image: account?.avatarUrl ? assetUrl(account.avatarUrl) : "" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 7,
            columnNumber: 710
          }, this),
          /* @__PURE__ */ jsxDEV("span", { children: [
            /* @__PURE__ */ jsxDEV("b", { style: { fontSize: 12 }, children: accountLoading ? "Loading…" : accountError ? "Account unavailable" : account?.name || "Sign in required" }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 7,
              columnNumber: 725
            }, this),
            /* @__PURE__ */ jsxDEV("small", { style: { display: "block", opacity: 0.58 }, children: "Your space" }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 7,
              columnNumber: 763
            }, this)
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 7,
            columnNumber: 719
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 7,
          columnNumber: 603
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 7,
        columnNumber: 409
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 7,
      columnNumber: 63
    }, this),
    /* @__PURE__ */ jsxDEV("main", { className: "main-content", children: [
      /* @__PURE__ */ jsxDEV("div", { className: "main-toolbar glass", children: [
        /* @__PURE__ */ jsxDEV("span", { className: "toolbar-note", children: "A little room to feel." }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 7,
          columnNumber: 920
        }, this),
        /* @__PURE__ */ jsxDEV(NotificationBell, {}, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 7,
          columnNumber: 980
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 7,
        columnNumber: 884
      }, this),
      children
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 7,
      columnNumber: 853
    }, this),
    /* @__PURE__ */ jsxDEV("nav", { className: "mobile-bar glass", children: nav.map(([href, label, I]) => /* @__PURE__ */ jsxDEV("a", { href, className: path === href ? "active" : "", onClick: link, children: [
      /* @__PURE__ */ jsxDEV(I, {}, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 7,
        columnNumber: 1160
      }, this),
      /* @__PURE__ */ jsxDEV("span", { children: label.split(" ")[0] }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 7,
        columnNumber: 1164
      }, this)
    ] }, href, true, {
      fileName: "<stdin>",
      lineNumber: 7,
      columnNumber: 1083
    }, this)) }, void 0, false, {
      fileName: "<stdin>",
      lineNumber: 7,
      columnNumber: 1022
    }, this)
  ] }, void 0, true, {
    fileName: "<stdin>",
    lineNumber: 7,
    columnNumber: 40
  }, this);
}
function Dashboard({ toast }) {
  let [emotion, setEmotion] = useState("Love"), [message, setMessage] = useState(""), [day, setDay] = useState(null);
  const submit = async () => {
    if (!message.trim()) return toast("Add a few words first");
    await sendFeeling({ emotion, message, recipient: "Amelia" });
    setMessage("");
    toast("Your feeling is on its way \u2728");
  };
  return /* @__PURE__ */ jsxDEV(Fragment, { children: [
    /* @__PURE__ */ jsxDEV("section", { className: "ink-hero", children: [
      /* @__PURE__ */ jsxDEV("div", { className: "row", children: [
        /* @__PURE__ */ jsxDEV(Avatar, { large: true }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 8,
          columnNumber: 382
        }, this),
        /* @__PURE__ */ jsxDEV("div", { children: [
          /* @__PURE__ */ jsxDEV("div", { className: "eyebrow", style: { color: "#D6B294" }, children: "MONDAY, MAY 19" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 8,
            columnNumber: 402
          }, this),
          /* @__PURE__ */ jsxDEV("h1", { className: "serif", style: { fontSize: 34, margin: "3px 0" }, children: "Good morning, Maya." }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 8,
            columnNumber: 473
          }, this),
          /* @__PURE__ */ jsxDEV("span", { style: { opacity: 0.7, fontSize: 13 }, children: "A little feeling can go a long way." }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 8,
            columnNumber: 556
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 8,
          columnNumber: 397
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 8,
        columnNumber: 361
      }, this),
      /* @__PURE__ */ jsxDEV("button", { className: "icon-btn", "aria-label": "Notifications", onClick: () => toast("You\u2019re all caught up"), style: { position: "absolute", right: 22, top: 22, zIndex: 2 }, children: [
        /* @__PURE__ */ jsxDEV(Bell, { size: 18 }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 8,
          columnNumber: 804
        }, this),
        /* @__PURE__ */ jsxDEV("i", { style: { position: "absolute", width: 8, height: 8, background: "var(--orange)", borderRadius: "50%", right: 7, top: 6 } }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 8,
          columnNumber: 821
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 8,
        columnNumber: 649
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 8,
      columnNumber: 331
    }, this),
    /* @__PURE__ */ jsxDEV("div", { className: "dash-grid", children: [
      /* @__PURE__ */ jsxDEV(Card, { className: "index-card", children: [
        /* @__PURE__ */ jsxDEV("div", { children: [
          /* @__PURE__ */ jsxDEV("div", { className: "eyebrow", children: "Your Emotions Index" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 8,
            columnNumber: 1012
          }, this),
          /* @__PURE__ */ jsxDEV("h2", { className: "serif", style: { fontSize: 28, margin: "10px 0 5px" }, children: "Growing gently." }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 8,
            columnNumber: 1062
          }, this),
          /* @__PURE__ */ jsxDEV("p", { className: "muted small", children: [
            "You showed up for your people",
            /* @__PURE__ */ jsxDEV("br", {}, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 8,
              columnNumber: 1202
            }, this),
            "this week. ",
            /* @__PURE__ */ jsxDEV("span", { className: "orange", children: "\u2191 8 since last week" }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 8,
              columnNumber: 1218
            }, this)
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 8,
            columnNumber: 1146
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 8,
          columnNumber: 1007
        }, this),
        /* @__PURE__ */ jsxDEV(Ring, {}, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 8,
          columnNumber: 1279
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 8,
        columnNumber: 978
      }, this),
      /* @__PURE__ */ jsxDEV(Card, { children: [
        /* @__PURE__ */ jsxDEV("div", { className: "between", children: [
          /* @__PURE__ */ jsxDEV("div", { children: [
            /* @__PURE__ */ jsxDEV("div", { className: "eyebrow", children: "Your Emotions Block" }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 8,
              columnNumber: 1329
            }, this),
            /* @__PURE__ */ jsxDEV("div", { className: "muted small", children: "Care, taking shape" }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 8,
              columnNumber: 1379
            }, this)
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 8,
            columnNumber: 1324
          }, this),
          /* @__PURE__ */ jsxDEV("button", { className: "icon-btn", "aria-label": "Explore block", onClick: () => toast("Your block reflects the feelings you share"), children: /* @__PURE__ */ jsxDEV(RotateCw, { size: 16 }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 8,
            columnNumber: 1560
          }, this) }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 8,
            columnNumber: 1438
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 8,
          columnNumber: 1299
        }, this),
        /* @__PURE__ */ jsxDEV("div", { className: "block-widget", children: /* @__PURE__ */ jsxDEV("div", { className: "block-bars", children: [55, 84, 42, 108, 67].map((h, i) => /* @__PURE__ */ jsxDEV("i", { style: { height: h } }, i, false, {
          fileName: "<stdin>",
          lineNumber: 8,
          columnNumber: 1684
        }, this)) }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 8,
          columnNumber: 1626
        }, this) }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 8,
          columnNumber: 1596
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 8,
        columnNumber: 1293
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 8,
      columnNumber: 951
    }, this),
    /* @__PURE__ */ jsxDEV(Card, { className: "send-card", children: [
      /* @__PURE__ */ jsxDEV("div", { className: "between", children: [
        /* @__PURE__ */ jsxDEV("div", { children: [
          /* @__PURE__ */ jsxDEV("div", { className: "eyebrow orange", children: "Send a feeling" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 8,
            columnNumber: 1800
          }, this),
          /* @__PURE__ */ jsxDEV("h2", { className: "serif", style: { fontSize: 26, margin: "5px 0" }, children: "What\u2019s on your heart?" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 8,
            columnNumber: 1852
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 8,
          columnNumber: 1795
        }, this),
        /* @__PURE__ */ jsxDEV(Glyph, { name: "Love" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 8,
          columnNumber: 1943
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 8,
        columnNumber: 1770
      }, this),
      /* @__PURE__ */ jsxDEV("div", { className: "emotion-select", children: emotions.map((x) => /* @__PURE__ */ jsxDEV("button", { className: emotion === x.name ? "selected" : "", onClick: () => setEmotion(x.name), children: [
        /* @__PURE__ */ jsxDEV(Glyph, { name: x.name, size: 19 }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 8,
          columnNumber: 2115
        }, this),
        x.name
      ] }, x.name, true, {
        fileName: "<stdin>",
        lineNumber: 8,
        columnNumber: 2018
      }, this)) }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 8,
        columnNumber: 1969
      }, this),
      /* @__PURE__ */ jsxDEV("div", { className: "grid", style: { gridTemplateColumns: "minmax(140px,.55fr) 1.45fr", alignItems: "end" }, children: [
        /* @__PURE__ */ jsxDEV("div", { className: "field", children: [
          /* @__PURE__ */ jsxDEV("label", { htmlFor: "to", children: "To" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 8,
            columnNumber: 2293
          }, this),
          /* @__PURE__ */ jsxDEV("select", { className: "input", id: "to", children: [
            /* @__PURE__ */ jsxDEV("option", { children: "Amelia Rose" }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 8,
              columnNumber: 2357
            }, this),
            /* @__PURE__ */ jsxDEV("option", { children: "Jonah Chen" }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 8,
              columnNumber: 2385
            }, this),
            /* @__PURE__ */ jsxDEV("option", { children: "Choose a connection\u2026" }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 8,
              columnNumber: 2412
            }, this)
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 8,
            columnNumber: 2323
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 8,
          columnNumber: 2270
        }, this),
        /* @__PURE__ */ jsxDEV("div", { className: "field", children: [
          /* @__PURE__ */ jsxDEV("label", { htmlFor: "feeling", children: "Your message" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 8,
            columnNumber: 2487
          }, this),
          /* @__PURE__ */ jsxDEV("div", { style: { display: "flex", gap: 8 }, children: [
            /* @__PURE__ */ jsxDEV("input", { className: "input", id: "feeling", value: message, onChange: (e) => setMessage(e.target.value), placeholder: "Write a little something\u2026" }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 8,
              columnNumber: 2568
            }, this),
            /* @__PURE__ */ jsxDEV("button", { className: "icon-btn", "aria-label": "Add attachment", onClick: () => toast("Attachment picker coming along soon"), children: /* @__PURE__ */ jsxDEV(Smile, { size: 19 }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 8,
              columnNumber: 2820
            }, this) }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 8,
              columnNumber: 2704
            }, this),
            /* @__PURE__ */ jsxDEV(Btn, { kind: "primary", icon: Send, onClick: submit, children: "Send" }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 8,
              columnNumber: 2847
            }, this)
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 8,
            columnNumber: 2532
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 8,
          columnNumber: 2464
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 8,
        columnNumber: 2172
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 8,
      columnNumber: 1742
    }, this),
    /* @__PURE__ */ jsxDEV("div", { className: "dash-grid", children: [
      /* @__PURE__ */ jsxDEV(Card, { children: [
        /* @__PURE__ */ jsxDEV("div", { className: "between", children: [
          /* @__PURE__ */ jsxDEV("div", { children: [
            /* @__PURE__ */ jsxDEV("div", { className: "eyebrow", children: "Happiness calendar" }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 8,
              columnNumber: 2994
            }, this),
            /* @__PURE__ */ jsxDEV("h3", { className: "serif", style: { fontSize: 24, margin: "5px 0" }, children: "May 2025" }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 8,
              columnNumber: 3043
            }, this)
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 8,
            columnNumber: 2989
          }, this),
          /* @__PURE__ */ jsxDEV("button", { className: "icon-btn", "aria-label": "Next month", children: /* @__PURE__ */ jsxDEV(ChevronDown, { size: 16 }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 8,
            columnNumber: 3174
          }, this) }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 8,
            columnNumber: 3121
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 8,
          columnNumber: 2964
        }, this),
        /* @__PURE__ */ jsxDEV("div", { className: "calendar-grid", children: ["M", "T", "W", "T", "F", "S", "S", ...Array.from({ length: 35 }, (_, i) => i < 3 ? "" : i - 2 > 31 ? "" : String(i - 2))].map((x, i) => /* @__PURE__ */ jsxDEV("span", { className: i > 6 && x ? "day " + ([8, 12, 15, 18, 24, 29].includes(Number(x)) ? "marked " : "") + (day === x ? "active" : "") : "", onClick: () => i > 6 && x && setDay(x), children: x }, i, false, {
          fileName: "<stdin>",
          lineNumber: 8,
          columnNumber: 3349
        }, this)) }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 8,
          columnNumber: 3213
        }, this),
        day && /* @__PURE__ */ jsxDEV("p", { className: "small muted", children: [
          "May ",
          day,
          ": A moment of appreciation with Amelia."
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 8,
          columnNumber: 3524
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 8,
        columnNumber: 2958
      }, this),
      /* @__PURE__ */ jsxDEV(Card, { children: [
        /* @__PURE__ */ jsxDEV("div", { className: "eyebrow", children: "A moment to pause" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 8,
          columnNumber: 3617
        }, this),
        /* @__PURE__ */ jsxDEV("h3", { className: "serif", style: { fontSize: 26, margin: "10px 0" }, children: "Take one soft breath." }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 8,
          columnNumber: 3665
        }, this),
        /* @__PURE__ */ jsxDEV("p", { className: "muted", children: "Notice where your shoulders are. Let them rest. You can reach out when you\u2019re ready." }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 8,
          columnNumber: 3751
        }, this),
        /* @__PURE__ */ jsxDEV(Btn, { onClick: () => toast("Breathe in\u2026 and let it go."), children: [
          "Take a moment ",
          /* @__PURE__ */ jsxDEV(Wind, { size: 16 }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 8,
            columnNumber: 3929
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 8,
          columnNumber: 3860
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 8,
        columnNumber: 3611
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 8,
      columnNumber: 2931
    }, this),
    /* @__PURE__ */ jsxDEV(Card, { style: { marginTop: 18 }, children: [
      /* @__PURE__ */ jsxDEV("div", { className: "between", children: [
        /* @__PURE__ */ jsxDEV("div", { children: [
          /* @__PURE__ */ jsxDEV("div", { className: "eyebrow", children: "Recent activity" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 8,
            columnNumber: 4024
          }, this),
          /* @__PURE__ */ jsxDEV("h3", { className: "serif", style: { fontSize: 24, margin: "5px 0 13px" }, children: "A little love, lately." }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 8,
            columnNumber: 4070
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 8,
          columnNumber: 4019
        }, this),
        /* @__PURE__ */ jsxDEV("a", { href: "/timeline", onClick: link, className: "small orange", children: "See all \u2192" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 8,
          columnNumber: 4167
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 8,
        columnNumber: 3994
      }, this),
      /* @__PURE__ */ jsxDEV("div", { className: "activity-list", children: [["Amelia sent you Love", "\u201CThinking of you, always.\u201D", "2 hours ago", "Love"], ["You thanked Jonah", "\u201CYou made a hard day easier.\u201D", "Yesterday", "Thank You"]].map(([a, b, c, d]) => /* @__PURE__ */ jsxDEV("div", { className: "activity-item", children: [
        /* @__PURE__ */ jsxDEV(Glyph, { name: d }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 8,
          columnNumber: 4489
        }, this),
        /* @__PURE__ */ jsxDEV("div", { children: [
          /* @__PURE__ */ jsxDEV("p", { children: a }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 8,
            columnNumber: 4511
          }, this),
          /* @__PURE__ */ jsxDEV("small", { children: [
            b,
            " \xB7 ",
            c
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 8,
            columnNumber: 4521
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 8,
          columnNumber: 4506
        }, this),
        /* @__PURE__ */ jsxDEV(ChevronRight, { size: 16, style: { marginLeft: "auto", opacity: 0.45 } }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 8,
          columnNumber: 4551
        }, this)
      ] }, a, true, {
        fileName: "<stdin>",
        lineNumber: 8,
        columnNumber: 4450
      }, this)) }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 8,
        columnNumber: 4246
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 8,
      columnNumber: 3965
    }, this)
  ] }, void 0, true, {
    fileName: "<stdin>",
    lineNumber: 8,
    columnNumber: 329
  }, this);
}
const acts = [{ id: 1, type: "Love", direction: "received", from: "Amelia Rose", to: "Maya Chen", message: "Thinking of you, always. I\u2019m so glad we found our way back to each other.", time: "2 hours ago" }, { id: 2, type: "Gratitude", direction: "sent", from: "Maya Chen", to: "Jonah Chen", message: "Thank you for making the long drive feel like no time at all.", time: "Yesterday" }, { id: 3, type: "Appreciation", direction: "received", from: "Jonah Chen", to: "Maya Chen", message: "You make even the ordinary days feel a little brighter.", time: "Monday" }, { id: 4, type: "Mindfulness", direction: "sent", from: "Maya Chen", to: "Amelia Rose", message: "A gentle reminder to take a breath. You don\u2019t have to do it all today.", time: "Sunday" }, { id: 5, type: "Apology", direction: "received", from: "Amelia Rose", to: "Maya Chen", message: "I\u2019m sorry I disappeared when things got hard. I\u2019m here now.", time: "May 14" }];
function Timeline({ toast }) {
  let [f, setF] = useState("All"), [emo, setEmo] = useState("All");
  let list = acts.filter((a) => (f === "All" || a.direction === f.toLowerCase()) && (emo === "All" || a.type === emo));
  return /* @__PURE__ */ jsxDEV(Fragment, { children: [
    /* @__PURE__ */ jsxDEV("div", { className: "page-head", children: [
      /* @__PURE__ */ jsxDEV("div", { children: [
        /* @__PURE__ */ jsxDEV("div", { className: "eyebrow orange", children: "A record of reaching out" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 10,
          columnNumber: 223
        }, this),
        /* @__PURE__ */ jsxDEV("h1", { className: "page-title serif", children: "Your timeline" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 10,
          columnNumber: 285
        }, this),
        /* @__PURE__ */ jsxDEV("span", { className: "muted", children: "Little moments that made a difference." }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 10,
          columnNumber: 336
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 10,
        columnNumber: 218
      }, this),
      /* @__PURE__ */ jsxDEV(Btn, { kind: "primary", icon: Plus, onClick: () => go("/dashboard"), children: "Send a feeling" }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 10,
        columnNumber: 411
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 10,
      columnNumber: 191
    }, this),
    /* @__PURE__ */ jsxDEV("div", { className: "filter-row", children: [
      ["All", "Sent", "Received"].map((x) => /* @__PURE__ */ jsxDEV("button", { className: "filter-btn " + (f === x ? "active" : ""), onClick: () => setF(x), children: x }, x, false, {
        fileName: "<stdin>",
        lineNumber: 10,
        columnNumber: 562
      }, this)),
      /* @__PURE__ */ jsxDEV("select", { className: "input", style: { width: "auto", padding: "9px 14px" }, value: emo, onChange: (e) => setEmo(e.target.value), children: [
        /* @__PURE__ */ jsxDEV("option", { children: "All" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 10,
          columnNumber: 777
        }, this),
        emotions.map((x) => /* @__PURE__ */ jsxDEV("option", { children: x.name }, x.name, false, {
          fileName: "<stdin>",
          lineNumber: 10,
          columnNumber: 814
        }, this))
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 10,
        columnNumber: 660
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 10,
      columnNumber: 500
    }, this),
    /* @__PURE__ */ jsxDEV("div", { className: "timeline-list", children: list.map((a) => /* @__PURE__ */ jsxDEV("article", { className: "timeline-card neu-raised", children: [
      /* @__PURE__ */ jsxDEV("div", { className: "between", children: [
        /* @__PURE__ */ jsxDEV("div", { className: "row", children: [
          /* @__PURE__ */ jsxDEV(Glyph, { name: a.type }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 10,
            columnNumber: 1016
          }, this),
          /* @__PURE__ */ jsxDEV("div", { children: [
            /* @__PURE__ */ jsxDEV("div", { style: { fontWeight: 700 }, children: [
              "You ",
              a.direction === "sent" ? "sent" : "received",
              " ",
              a.type
            ] }, void 0, true, {
              fileName: "<stdin>",
              lineNumber: 10,
              columnNumber: 1043
            }, this),
            /* @__PURE__ */ jsxDEV("div", { className: "timeline-meta", children: [
              a.from,
              " \u2192 ",
              a.to,
              " \xB7 ",
              a.time
            ] }, void 0, true, {
              fileName: "<stdin>",
              lineNumber: 10,
              columnNumber: 1132
            }, this)
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 10,
            columnNumber: 1038
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 10,
          columnNumber: 995
        }, this),
        /* @__PURE__ */ jsxDEV("button", { className: "icon-btn", "aria-label": "More activity options", children: /* @__PURE__ */ jsxDEV(MoreHorizontal, { size: 18 }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 10,
          columnNumber: 1273
        }, this) }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 10,
          columnNumber: 1209
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 10,
        columnNumber: 970
      }, this),
      /* @__PURE__ */ jsxDEV("p", { className: "timeline-msg", children: [
        "\u201C",
        a.message,
        "\u201D"
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 10,
        columnNumber: 1315
      }, this),
      /* @__PURE__ */ jsxDEV("div", { className: "timeline-actions", children: [
        /* @__PURE__ */ jsxDEV(Btn, { icon: Check, onClick: () => toast("Acknowledged with care"), children: "Acknowledge" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 10,
          columnNumber: 1394
        }, this),
        /* @__PURE__ */ jsxDEV(Btn, { kind: "plain", icon: RotateCw, onClick: () => {
          go("/dashboard");
          toast("Choose a feeling to send back");
        }, children: "Reciprocate" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 10,
          columnNumber: 1475
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 10,
        columnNumber: 1360
      }, this)
    ] }, a.id, true, {
      fileName: "<stdin>",
      lineNumber: 10,
      columnNumber: 913
    }, this)) }, void 0, false, {
      fileName: "<stdin>",
      lineNumber: 10,
      columnNumber: 869
    }, this),
    /* @__PURE__ */ jsxDEV("div", { className: "small muted", style: { textAlign: "center", padding: 22 }, children: "You\u2019re all caught up for now." }, void 0, false, {
      fileName: "<stdin>",
      lineNumber: 10,
      columnNumber: 1622
    }, this)
  ] }, void 0, true, {
    fileName: "<stdin>",
    lineNumber: 10,
    columnNumber: 189
  }, this);
}
function Chat() {
  let [selected, setSelected] = useState(0), [thread, setThread] = useState(false), [text, setText] = useState(""), [msgs, setMsgs] = useState([["theirs", "I\u2019ve been thinking about what you said. Thank you for trusting me with it."], ["mine", "Thank you for listening, Amelia. It means a lot."], ["theirs", "Always. How\u2019s your week feeling?"]]);
  let names = ["Amelia Rose", "Jonah Chen", "The Sunday Crew"];
  const submit = () => {
    if (!text.trim()) return;
    setMsgs([...msgs, ["mine", text.trim()]]);
    setText("");
    setTimeout(() => setMsgs((m) => [...m, ["theirs", "Sending a little warmth right back."]]), 850);
  };
  return /* @__PURE__ */ jsxDEV("div", { className: "chat-layout " + (thread ? "thread-open" : ""), children: [
    /* @__PURE__ */ jsxDEV("aside", { className: "chat-list", children: [
      /* @__PURE__ */ jsxDEV("div", { className: "between", children: [
        /* @__PURE__ */ jsxDEV("h2", { className: "serif", style: { fontSize: 25, margin: 0 }, children: "Messages" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 11,
          columnNumber: 697
        }, this),
        /* @__PURE__ */ jsxDEV("button", { className: "icon-btn", "aria-label": "New message", children: /* @__PURE__ */ jsxDEV(Plus, { size: 18 }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 11,
          columnNumber: 817
        }, this) }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 11,
          columnNumber: 763
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 11,
        columnNumber: 672
      }, this),
      /* @__PURE__ */ jsxDEV("input", { className: "input", style: { margin: "18px 0" }, placeholder: "Find a conversation", "aria-label": "Find conversation" }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 11,
        columnNumber: 849
      }, this),
      names.map((n, i) => /* @__PURE__ */ jsxDEV("div", { className: "convo " + (selected === i ? "active" : ""), onClick: () => {
        setSelected(i);
        setThread(true);
      }, children: [
        /* @__PURE__ */ jsxDEV("span", { style: { position: "relative" }, children: [
          /* @__PURE__ */ jsxDEV(Avatar, { name: n }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 11,
            columnNumber: 1128
          }, this),
          i < 2 && /* @__PURE__ */ jsxDEV("i", { className: "online", style: { position: "absolute", right: 0, bottom: 0 } }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 11,
            columnNumber: 1152
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 11,
          columnNumber: 1092
        }, this),
        /* @__PURE__ */ jsxDEV("div", { style: { minWidth: 0 }, children: [
          /* @__PURE__ */ jsxDEV("p", { children: n }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 11,
            columnNumber: 1256
          }, this),
          /* @__PURE__ */ jsxDEV("small", { children: "A little message, a little care." }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 11,
            columnNumber: 1266
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 11,
          columnNumber: 1230
        }, this),
        i === 0 && /* @__PURE__ */ jsxDEV("span", { className: "small orange", children: "1" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 11,
          columnNumber: 1327
        }, this)
      ] }, n, true, {
        fileName: "<stdin>",
        lineNumber: 11,
        columnNumber: 984
      }, this))
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 11,
      columnNumber: 643
    }, this),
    /* @__PURE__ */ jsxDEV("section", { className: "chat-thread", children: [
      /* @__PURE__ */ jsxDEV("header", { className: "chat-head", children: [
        /* @__PURE__ */ jsxDEV("div", { className: "row", children: [
          /* @__PURE__ */ jsxDEV("button", { className: "icon-btn back-chat", "aria-label": "Back to chats", onClick: () => setThread(false), children: /* @__PURE__ */ jsxDEV(ArrowLeft, { size: 17 }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 11,
            columnNumber: 1564
          }, this) }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 11,
            columnNumber: 1467
          }, this),
          /* @__PURE__ */ jsxDEV(Avatar, { name: names[selected] }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 11,
            columnNumber: 1595
          }, this),
          /* @__PURE__ */ jsxDEV("div", { children: [
            /* @__PURE__ */ jsxDEV("b", { children: names[selected] }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 11,
              columnNumber: 1632
            }, this),
            /* @__PURE__ */ jsxDEV("div", { style: { fontSize: 11, opacity: 0.67 }, children: [
              /* @__PURE__ */ jsxDEV("i", { className: "online" }, void 0, false, {
                fileName: "<stdin>",
                lineNumber: 11,
                columnNumber: 1695
              }, this),
              " Active now"
            ] }, void 0, true, {
              fileName: "<stdin>",
              lineNumber: 11,
              columnNumber: 1656
            }, this)
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 11,
            columnNumber: 1627
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 11,
          columnNumber: 1446
        }, this),
        /* @__PURE__ */ jsxDEV("button", { className: "icon-btn", "aria-label": "Conversation options", children: /* @__PURE__ */ jsxDEV(MoreHorizontal, { size: 18 }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 11,
          columnNumber: 1810
        }, this) }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 11,
          columnNumber: 1747
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 11,
        columnNumber: 1416
      }, this),
      /* @__PURE__ */ jsxDEV("div", { className: "chat-messages", children: [
        msgs.map(([who, msg], i) => /* @__PURE__ */ jsxDEV("div", { className: "bubble " + who, children: [
          msg,
          who === "mine" && i === msgs.length - 1 && /* @__PURE__ */ jsxDEV("div", { style: { textAlign: "right", fontSize: 10, opacity: 0.7, marginTop: 4 }, children: [
            "Seen ",
            /* @__PURE__ */ jsxDEV(CheckCheck, { size: 12 }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 11,
              columnNumber: 2062
            }, this)
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 11,
            columnNumber: 1989
          }, this)
        ] }, i, true, {
          fileName: "<stdin>",
          lineNumber: 11,
          columnNumber: 1911
        }, this)),
        /* @__PURE__ */ jsxDEV("div", { className: "typing", "aria-label": "Amelia is typing", children: [
          /* @__PURE__ */ jsxDEV("i", {}, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 11,
            columnNumber: 2154
          }, this),
          /* @__PURE__ */ jsxDEV("i", {}, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 11,
            columnNumber: 2158
          }, this),
          /* @__PURE__ */ jsxDEV("i", {}, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 11,
            columnNumber: 2162
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 11,
          columnNumber: 2100
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 11,
        columnNumber: 1855
      }, this),
      /* @__PURE__ */ jsxDEV("div", { className: "chat-composer glass", children: [
        /* @__PURE__ */ jsxDEV("button", { className: "icon-btn", "aria-label": "Attach emotion", onClick: () => setText((t) => t + " [Love]"), children: /* @__PURE__ */ jsxDEV(Heart, { size: 17 }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 11,
          columnNumber: 2310
        }, this) }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 11,
          columnNumber: 2215
        }, this),
        /* @__PURE__ */ jsxDEV("input", { value: text, onChange: (e) => setText(e.target.value), onKeyDown: (e) => e.key === "Enter" && submit(), placeholder: "Write a message\u2026", "aria-label": "Message" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 11,
          columnNumber: 2337
        }, this),
        /* @__PURE__ */ jsxDEV("button", { className: "icon-btn", "aria-label": "Emoji picker", onClick: () => setText((t) => t + " \u2600"), children: /* @__PURE__ */ jsxDEV(Smile, { size: 18 }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 11,
          columnNumber: 2577
        }, this) }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 11,
          columnNumber: 2489
        }, this),
        /* @__PURE__ */ jsxDEV("button", { className: "icon-btn", "aria-label": "Send message", onClick: submit, style: { background: "var(--orange)", color: "var(--whistler)" }, children: /* @__PURE__ */ jsxDEV(Send, { size: 17 }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 11,
          columnNumber: 2737
        }, this) }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 11,
          columnNumber: 2604
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 11,
        columnNumber: 2178
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 11,
      columnNumber: 1383
    }, this),
    /* @__PURE__ */ jsxDEV("aside", { className: "chat-detail", children: [
      /* @__PURE__ */ jsxDEV("div", { className: "eyebrow", children: "Your connection" }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 11,
        columnNumber: 2810
      }, this),
      /* @__PURE__ */ jsxDEV("div", { style: { textAlign: "center", padding: "25px 0" }, children: [
        /* @__PURE__ */ jsxDEV(Avatar, { name: names[selected], large: true }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 11,
          columnNumber: 2907
        }, this),
        /* @__PURE__ */ jsxDEV("h3", { className: "serif", style: { fontSize: 23, margin: "10px 0 4px" }, children: names[selected] }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 11,
          columnNumber: 2945
        }, this),
        /* @__PURE__ */ jsxDEV("span", { className: "small muted", children: "A friend, for 8 years" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 11,
          columnNumber: 3031
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 11,
        columnNumber: 2856
      }, this),
      /* @__PURE__ */ jsxDEV("div", { className: "neu-inset", style: { padding: 14, borderRadius: 16 }, children: [
        /* @__PURE__ */ jsxDEV("div", { className: "eyebrow", children: "A recent feeling" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 11,
          columnNumber: 3159
        }, this),
        /* @__PURE__ */ jsxDEV("div", { className: "row", style: { marginTop: 10 }, children: [
          /* @__PURE__ */ jsxDEV(Glyph, { name: "Gratitude", size: 18 }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 11,
            columnNumber: 3250
          }, this),
          /* @__PURE__ */ jsxDEV("b", { className: "small", children: "Gratitude \xB7 May 18" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 11,
            columnNumber: 3285
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 11,
          columnNumber: 3206
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 11,
        columnNumber: 3095
      }, this),
      /* @__PURE__ */ jsxDEV("p", { className: "small muted", style: { marginTop: 20 }, children: "Your conversations are private, just between you." }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 11,
        columnNumber: 3340
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 11,
      columnNumber: 2779
    }, this)
  ] }, void 0, true, {
    fileName: "<stdin>",
    lineNumber: 11,
    columnNumber: 585
  }, this);
}
function Invite({ toast }) {
  let [code] = useState("FEEL-7K2M"), [email, setEmail] = useState(""), [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard?.writeText("https://feeltok.com/auth?invite=" + code);
    setCopied(true);
    toast("Invite link copied \u2014 pass it on with care");
    setTimeout(() => setCopied(false), 1800);
  };
  return /* @__PURE__ */ jsxDEV(Fragment, { children: [
    /* @__PURE__ */ jsxDEV("div", { className: "page-head", children: [
      /* @__PURE__ */ jsxDEV("div", { children: [
        /* @__PURE__ */ jsxDEV("div", { className: "eyebrow orange", children: "A little more connection" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 12,
          columnNumber: 358
        }, this),
        /* @__PURE__ */ jsxDEV("h1", { className: "page-title serif", children: "Invite a friend." }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 12,
          columnNumber: 420
        }, this),
        /* @__PURE__ */ jsxDEV("span", { className: "muted", children: "FeelTok grows one thoughtful invitation at a time." }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 12,
          columnNumber: 474
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 12,
        columnNumber: 353
      }, this),
      /* @__PURE__ */ jsxDEV("span", { className: "pill neu-raised", children: "3 invites left" }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 12,
        columnNumber: 561
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 12,
      columnNumber: 326
    }, this),
    /* @__PURE__ */ jsxDEV("div", { className: "invite-grid", children: [
      /* @__PURE__ */ jsxDEV(Card, { children: [
        /* @__PURE__ */ jsxDEV("div", { className: "eyebrow", children: "Your invitation" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 12,
          columnNumber: 657
        }, this),
        /* @__PURE__ */ jsxDEV("h2", { className: "serif", style: { fontSize: 29, margin: "8px 0" }, children: "Make the first hello." }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 12,
          columnNumber: 703
        }, this),
        /* @__PURE__ */ jsxDEV("p", { className: "muted", children: "This link can be used once. Share it with someone you\u2019d like to feel closer to." }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 12,
          columnNumber: 788
        }, this),
        /* @__PURE__ */ jsxDEV("div", { className: "code-box neu-inset", children: code }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 12,
          columnNumber: 892
        }, this),
        /* @__PURE__ */ jsxDEV("div", { className: "row", style: { flexWrap: "wrap" }, children: [
          /* @__PURE__ */ jsxDEV(Btn, { kind: "primary", icon: copied ? Check : Copy, onClick: copy, children: copied ? "Copied!" : "Copy invite link" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 12,
            columnNumber: 987
          }, this),
          /* @__PURE__ */ jsxDEV(Btn, { icon: Link2, onClick: copy, children: "Copy code" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 12,
            columnNumber: 1090
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 12,
          columnNumber: 940
        }, this),
        /* @__PURE__ */ jsxDEV("div", { className: "field", style: { marginTop: 24 }, children: [
          /* @__PURE__ */ jsxDEV("label", { htmlFor: "inviteEmail", children: "Or send by email" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 12,
            columnNumber: 1190
          }, this),
          /* @__PURE__ */ jsxDEV("div", { className: "row", children: [
            /* @__PURE__ */ jsxDEV("input", { id: "inviteEmail", className: "input", type: "email", placeholder: "friend@example.com", value: email, onChange: (e) => setEmail(e.target.value) }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 12,
              columnNumber: 1264
            }, this),
            /* @__PURE__ */ jsxDEV(Btn, { icon: Mail, onClick: () => {
              if (email.includes("@")) {
                toast("Invitation ready to send");
                setEmail("");
              } else toast("Add a valid email address");
            }, children: "Send" }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 12,
              columnNumber: 1406
            }, this)
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 12,
            columnNumber: 1243
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 12,
          columnNumber: 1144
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 12,
        columnNumber: 651
      }, this),
      /* @__PURE__ */ jsxDEV(Card, { children: [
        /* @__PURE__ */ jsxDEV("div", { className: "eyebrow", children: "A little keepsake" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 12,
          columnNumber: 1585
        }, this),
        /* @__PURE__ */ jsxDEV("h3", { className: "serif", style: { fontSize: 24, margin: "8px 0 18px" }, children: "Scan to join" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 12,
          columnNumber: 1633
        }, this),
        /* @__PURE__ */ jsxDEV("div", { className: "qr", "aria-label": "QR code invite", children: Array.from({ length: 121 }, (_, i) => /* @__PURE__ */ jsxDEV("b", { style: { opacity: (i * 17 + i % 7 * 3) % 11 < 5 ? 1 : 0 } }, i, false, {
          fileName: "<stdin>",
          lineNumber: 12,
          columnNumber: 1794
        }, this)) }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 12,
          columnNumber: 1714
        }, this),
        /* @__PURE__ */ jsxDEV("p", { className: "small muted", children: "One invite, one new connection." }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 12,
          columnNumber: 1856
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 12,
        columnNumber: 1579
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 12,
      columnNumber: 622
    }, this),
    /* @__PURE__ */ jsxDEV(Card, { style: { marginTop: 18 }, children: [
      /* @__PURE__ */ jsxDEV("div", { className: "between", children: [
        /* @__PURE__ */ jsxDEV("div", { children: [
          /* @__PURE__ */ jsxDEV("div", { className: "eyebrow", children: "Your invitations" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 12,
            columnNumber: 1990
          }, this),
          /* @__PURE__ */ jsxDEV("h3", { className: "serif", style: { fontSize: 25, margin: "6px 0 14px" }, children: "A few doors you\u2019ve opened." }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 12,
            columnNumber: 2037
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 12,
          columnNumber: 1985
        }, this),
        /* @__PURE__ */ jsxDEV("span", { className: "small muted", children: "1 of 4 used" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 12,
          columnNumber: 2138
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 12,
        columnNumber: 1960
      }, this),
      /* @__PURE__ */ jsxDEV("div", { style: { overflowX: "auto" }, children: /* @__PURE__ */ jsxDEV("table", { className: "table", children: [
        /* @__PURE__ */ jsxDEV("thead", { children: /* @__PURE__ */ jsxDEV("tr", { children: [
          /* @__PURE__ */ jsxDEV("th", { children: "INVITED" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 12,
            columnNumber: 2260
          }, this),
          /* @__PURE__ */ jsxDEV("th", { children: "CODE" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 12,
            columnNumber: 2276
          }, this),
          /* @__PURE__ */ jsxDEV("th", { children: "STATUS" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 12,
            columnNumber: 2289
          }, this),
          /* @__PURE__ */ jsxDEV("th", { children: "DATE" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 12,
            columnNumber: 2304
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 12,
          columnNumber: 2256
        }, this) }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 12,
          columnNumber: 2249
        }, this),
        /* @__PURE__ */ jsxDEV("tbody", { children: [
          /* @__PURE__ */ jsxDEV("tr", { children: [
            /* @__PURE__ */ jsxDEV("td", { children: "Amelia Rose" }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 12,
              columnNumber: 2341
            }, this),
            /* @__PURE__ */ jsxDEV("td", { children: "FEEL-1H9Q" }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 12,
              columnNumber: 2361
            }, this),
            /* @__PURE__ */ jsxDEV("td", { children: /* @__PURE__ */ jsxDEV("span", { className: "pill", style: { background: "#D6B294" }, children: "Used" }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 12,
              columnNumber: 2383
            }, this) }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 12,
              columnNumber: 2379
            }, this),
            /* @__PURE__ */ jsxDEV("td", { children: "May 10" }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 12,
              columnNumber: 2453
            }, this)
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 12,
            columnNumber: 2337
          }, this),
          /* @__PURE__ */ jsxDEV("tr", { children: [
            /* @__PURE__ */ jsxDEV("td", { children: "\u2014" }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 12,
              columnNumber: 2477
            }, this),
            /* @__PURE__ */ jsxDEV("td", { children: "FEEL-5N2P" }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 12,
              columnNumber: 2487
            }, this),
            /* @__PURE__ */ jsxDEV("td", { children: /* @__PURE__ */ jsxDEV("span", { className: "pill", style: { background: "rgba(42,26,29,.08)" }, children: "Pending" }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 12,
              columnNumber: 2509
            }, this) }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 12,
              columnNumber: 2505
            }, this),
            /* @__PURE__ */ jsxDEV("td", { children: "May 18" }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 12,
              columnNumber: 2593
            }, this)
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 12,
            columnNumber: 2473
          }, this),
          /* @__PURE__ */ jsxDEV("tr", { children: [
            /* @__PURE__ */ jsxDEV("td", { children: "\u2014" }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 12,
              columnNumber: 2617
            }, this),
            /* @__PURE__ */ jsxDEV("td", { children: "FEEL-9R4B" }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 12,
              columnNumber: 2627
            }, this),
            /* @__PURE__ */ jsxDEV("td", { children: /* @__PURE__ */ jsxDEV("span", { className: "pill", style: { background: "rgba(42,26,29,.08)" }, children: "Pending" }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 12,
              columnNumber: 2649
            }, this) }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 12,
              columnNumber: 2645
            }, this),
            /* @__PURE__ */ jsxDEV("td", { children: "May 19" }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 12,
              columnNumber: 2733
            }, this)
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 12,
            columnNumber: 2613
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 12,
          columnNumber: 2330
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 12,
        columnNumber: 2224
      }, this) }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 12,
        columnNumber: 2192
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 12,
      columnNumber: 1931
    }, this)
  ] }, void 0, true, {
    fileName: "<stdin>",
    lineNumber: 12,
    columnNumber: 324
  }, this);
}
function Profile({ toast }) {
  let [tog, setTog] = useState(() => {
    try {
      let p = JSON.parse(localStorage.getItem("feel-preferences") || "{}");
      return { app: p.inApp !== false, email: !!p.email, nudge: p.dailyNudge !== false };
    } catch {
      return { app: true, email: false, nudge: true };
    }
  }), [modal, setModal] = useState(false), [typed, setTyped] = useState("");
  return /* @__PURE__ */ jsxDEV(Fragment, { children: [
    /* @__PURE__ */ jsxDEV("div", { className: "page-head", children: [
      /* @__PURE__ */ jsxDEV("div", { children: [
        /* @__PURE__ */ jsxDEV("div", { className: "eyebrow orange", children: "A place that feels like yours" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 13,
          columnNumber: 350
        }, this),
        /* @__PURE__ */ jsxDEV("h1", { className: "page-title serif", children: "My profile" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 13,
          columnNumber: 417
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 13,
        columnNumber: 345
      }, this),
      /* @__PURE__ */ jsxDEV(Btn, { icon: Settings, onClick: () => toast("Your settings are right here"), children: "Settings" }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 13,
        columnNumber: 471
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 13,
      columnNumber: 318
    }, this),
    /* @__PURE__ */ jsxDEV("section", { className: "profile-hero neu-raised", children: [
      /* @__PURE__ */ jsxDEV(Avatar, { large: true }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 13,
        columnNumber: 609
      }, this),
      /* @__PURE__ */ jsxDEV("div", { style: { flex: 1 }, children: [
        /* @__PURE__ */ jsxDEV("h2", { className: "serif", style: { fontSize: 30, margin: "0 0 5px" }, children: "Maya Chen" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 13,
          columnNumber: 646
        }, this),
        /* @__PURE__ */ jsxDEV("p", { className: "muted", style: { margin: "0 0 8px" }, children: "\u201CI believe the best conversations happen over something warm.\u201D" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 13,
          columnNumber: 721
        }, this),
        /* @__PURE__ */ jsxDEV("div", { className: "row", children: [
          /* @__PURE__ */ jsxDEV("span", { className: "pill neu-inset", children: "Friend" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 13,
            columnNumber: 856
          }, this),
          /* @__PURE__ */ jsxDEV("span", { className: "pill neu-inset", children: "Daughter" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 13,
            columnNumber: 902
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 13,
          columnNumber: 835
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 13,
        columnNumber: 624
      }, this),
      /* @__PURE__ */ jsxDEV(Ring, {}, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 13,
        columnNumber: 962
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 13,
      columnNumber: 564
    }, this),
    /* @__PURE__ */ jsxDEV("div", { className: "profile-layout", children: [
      /* @__PURE__ */ jsxDEV(Card, { children: [
        /* @__PURE__ */ jsxDEV("div", { className: "eyebrow", children: "Your story" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 13,
          columnNumber: 1017
        }, this),
        /* @__PURE__ */ jsxDEV("h3", { className: "serif", style: { fontSize: 23, margin: "8px 0 16px" }, children: "A little about you." }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 13,
          columnNumber: 1058
        }, this),
        /* @__PURE__ */ jsxDEV("div", { className: "field", children: [
          /* @__PURE__ */ jsxDEV("label", { htmlFor: "profileName", children: "Name" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 13,
            columnNumber: 1169
          }, this),
          /* @__PURE__ */ jsxDEV("input", { className: "input", id: "profileName", defaultValue: "Maya Chen" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 13,
            columnNumber: 1210
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 13,
          columnNumber: 1146
        }, this),
        /* @__PURE__ */ jsxDEV("div", { className: "field", style: { marginTop: 13 }, children: [
          /* @__PURE__ */ jsxDEV("label", { htmlFor: "story", children: "My Story" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 13,
            columnNumber: 1330
          }, this),
          /* @__PURE__ */ jsxDEV("textarea", { className: "input", id: "story", defaultValue: "I believe the best conversations happen over something warm.", maxLength: "180" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 13,
            columnNumber: 1369
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 13,
          columnNumber: 1284
        }, this),
        /* @__PURE__ */ jsxDEV(Btn, { kind: "primary", style: { marginTop: 14 }, onClick: () => toast("Your story has been saved"), children: "Save profile" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 13,
          columnNumber: 1507
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 13,
        columnNumber: 1011
      }, this),
      /* @__PURE__ */ jsxDEV(Card, { children: [
        /* @__PURE__ */ jsxDEV("div", { className: "eyebrow", children: "A little peace of mind" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 13,
          columnNumber: 1630
        }, this),
        /* @__PURE__ */ jsxDEV("h3", { className: "serif", style: { fontSize: 23, margin: "8px 0" }, children: "Notifications" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 13,
          columnNumber: 1683
        }, this),
        [["app", "In-app notes"], ["email", "Email updates"], ["nudge", "A daily nudge"]].map(([k, label]) => /* @__PURE__ */ jsxDEV("div", { className: "setting-row", children: [
          /* @__PURE__ */ jsxDEV("span", { children: label }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 13,
            columnNumber: 1892
          }, this),
          /* @__PURE__ */ jsxDEV("button", { className: "switch " + (tog[k] ? "on" : ""), role: "switch", "aria-checked": tog[k], "aria-label": label, onClick: () => {
            let n = { ...tog, [k]: !tog[k] };
            setTog(n);
            localStorage.setItem("feel-preferences", JSON.stringify({ inApp: n.app, email: n.email, dailyNudge: n.nudge }));
          } }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 13,
            columnNumber: 1912
          }, this)
        ] }, k, true, {
          fileName: "<stdin>",
          lineNumber: 13,
          columnNumber: 1855
        }, this)),
        /* @__PURE__ */ jsxDEV("h3", { className: "serif", style: { fontSize: 22, margin: "23px 0 4px" }, children: "Privacy" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 13,
          columnNumber: 2180
        }, this),
        /* @__PURE__ */ jsxDEV("p", { className: "small muted", children: "We keep only what helps you feel connected. Your moments are never public." }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 13,
          columnNumber: 2256
        }, this),
        /* @__PURE__ */ jsxDEV("div", { className: "row", children: [
          /* @__PURE__ */ jsxDEV(Btn, { icon: Download, onClick: () => toast("Your data export is being prepared"), children: "Download my data" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 13,
            columnNumber: 2382
          }, this),
          /* @__PURE__ */ jsxDEV(Btn, { onClick: () => toast("Theme set to Whistler"), children: "Whistler / Ink" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 13,
            columnNumber: 2483
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 13,
          columnNumber: 2361
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 13,
        columnNumber: 1624
      }, this),
      /* @__PURE__ */ jsxDEV(Card, { children: [
        /* @__PURE__ */ jsxDEV("div", { className: "eyebrow", children: "Account" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 13,
          columnNumber: 2572
        }, this),
        /* @__PURE__ */ jsxDEV("h3", { className: "serif", style: { fontSize: 23, margin: "8px 0 15px" }, children: "Keep your account yours." }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 13,
          columnNumber: 2610
        }, this),
        /* @__PURE__ */ jsxDEV("div", { className: "field", children: [
          /* @__PURE__ */ jsxDEV("label", { htmlFor: "pass", children: "Change password" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 13,
            columnNumber: 2726
          }, this),
          /* @__PURE__ */ jsxDEV("input", { id: "pass", className: "input", type: "password", placeholder: "New password" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 13,
            columnNumber: 2771
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 13,
          columnNumber: 2703
        }, this),
        /* @__PURE__ */ jsxDEV(Btn, { style: { marginTop: 12 }, onClick: () => toast("Password updated securely"), children: "Update password" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 13,
          columnNumber: 2856
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 13,
        columnNumber: 2566
      }, this),
      /* @__PURE__ */ jsxDEV(Card, { className: "danger", children: [
        /* @__PURE__ */ jsxDEV("div", { className: "eyebrow orange", children: "Danger zone" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 13,
          columnNumber: 2986
        }, this),
        /* @__PURE__ */ jsxDEV("h3", { className: "serif", style: { fontSize: 23, margin: "8px 0" }, children: "Delete your account" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 13,
          columnNumber: 3035
        }, this),
        /* @__PURE__ */ jsxDEV("p", { className: "small muted", children: "This removes your profile and personal data. It can\u2019t be undone." }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 13,
          columnNumber: 3118
        }, this),
        /* @__PURE__ */ jsxDEV(Btn, { kind: "plain", icon: Trash2, onClick: () => setModal(true), children: "Delete account" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 13,
          columnNumber: 3213
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 13,
        columnNumber: 2961
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 13,
      columnNumber: 979
    }, this),
    modal && /* @__PURE__ */ jsxDEV("div", { className: "modal-backdrop", children: /* @__PURE__ */ jsxDEV("div", { className: "modal glass", role: "dialog", "aria-modal": "true", "aria-labelledby": "deleteTitle", children: [
      /* @__PURE__ */ jsxDEV("div", { className: "between", children: [
        /* @__PURE__ */ jsxDEV("h2", { id: "deleteTitle", className: "serif", style: { margin: 0 }, children: "Are you sure?" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 13,
          columnNumber: 3463
        }, this),
        /* @__PURE__ */ jsxDEV("button", { className: "icon-btn", "aria-label": "Close", onClick: () => setModal(false), children: /* @__PURE__ */ jsxDEV(X, {}, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 13,
          columnNumber: 3617
        }, this) }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 13,
          columnNumber: 3539
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 13,
        columnNumber: 3438
      }, this),
      /* @__PURE__ */ jsxDEV("p", { className: "muted", children: "Type DELETE to confirm. This can\u2019t be undone." }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 13,
        columnNumber: 3636
      }, this),
      /* @__PURE__ */ jsxDEV("input", { className: "input", value: typed, onChange: (e) => setTyped(e.target.value), placeholder: "Type DELETE" }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 13,
        columnNumber: 3706
      }, this),
      /* @__PURE__ */ jsxDEV("div", { className: "row", style: { marginTop: 16, justifyContent: "end" }, children: [
        /* @__PURE__ */ jsxDEV(Btn, { onClick: () => setModal(false), children: "Keep my account" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 13,
          columnNumber: 3876
        }, this),
        /* @__PURE__ */ jsxDEV(Btn, { kind: "primary", disabled: typed !== "DELETE", onClick: () => {
          setModal(false);
          toast("Account deletion request received");
        }, children: "Delete forever" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 13,
          columnNumber: 3932
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 13,
        columnNumber: 3811
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 13,
      columnNumber: 3347
    }, this) }, void 0, false, {
      fileName: "<stdin>",
      lineNumber: 13,
      columnNumber: 3315
    }, this)
  ] }, void 0, true, {
    fileName: "<stdin>",
    lineNumber: 13,
    columnNumber: 316
  }, this);
}
function Auth({ toast, onAuthenticated }) {
  let [tab, setTab] = useState(new URLSearchParams(location.search).has("join") ? "join" : "login"), [step, setStep] = useState(1), [show, setShow] = useState(false), [forgot, setForgot] = useState(false), [roles, setRoles] = useState(["Friend"]), [loginEmail, setLoginEmail] = useState(""), [loginPassword, setLoginPassword] = useState(""), [forgotEmail, setForgotEmail] = useState(""), [joinName, setJoinName] = useState(""), [joinStory, setJoinStory] = useState(""), [joinEmail, setJoinEmail] = useState(""), [joinPassword, setJoinPassword] = useState(""), [joinConfirmPassword, setJoinConfirmPassword] = useState(""), [joinPasswordVisible, setJoinPasswordVisible] = useState(false), [joinConfirmPasswordVisible, setJoinConfirmPasswordVisible] = useState(false), [authError, setAuthError] = useState("");
  useEffect(() => {
    setShow(false);
    setJoinPasswordVisible(false);
    setJoinConfirmPasswordVisible(false);
  }, [tab, step, forgot]);
  const login = async () => {
    const email = loginEmail.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !loginPassword) return setAuthError("Enter your email address and password.");
    const result = await apiRequest("/auth/login", { method: "POST", body: { email, password: loginPassword } });
    if (result.error) return setAuthError(result.error.message);
    onAuthenticated?.(result.data?.user);
    setAuthError("");
    go("/dashboard");
    toast("Welcome back.");
  };
  const register = async () => {
    const email = joinEmail.trim().toLowerCase();
    if (!joinName.trim()) return setAuthError("Enter your name to continue.");
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return setAuthError("Enter a valid email address.");
    if (joinPassword.length < 8) return setAuthError("Use at least 8 characters for your password.");
    if (joinPassword !== joinConfirmPassword) return setAuthError("The passwords do not match.");
    const result = await apiRequest("/auth/register", { method: "POST", body: { name: joinName.trim(), story: joinStory, email, password: joinPassword } });
    if (result.error) return setAuthError(result.error.message);
    onAuthenticated?.(result.data?.user);
    setAuthError("");
    go("/dashboard");
    toast("You’re in. Welcome to FeelTok.");
  };
  const requestReset = async () => {
    const result = await apiRequest("/auth/forgot-password", { method: "POST", body: { email: forgotEmail } });
    toast(result.error ? result.error.message : "If there’s an account, a reset link is on its way.");
  };
  const continueRegistration = () => {
    if (!joinName.trim()) return setAuthError("Enter your name to continue.");
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(joinEmail.trim())) return setAuthError("Enter a valid email address.");
    setAuthError("");
    setStep(2);
  };
  return /* @__PURE__ */ jsxDEV("div", { className: "auth-wrap", children: [
    /* @__PURE__ */ jsxDEV(Orb, { className: "auth-scene" }, void 0, false, {
      fileName: "<stdin>",
      lineNumber: 14,
      columnNumber: 480
    }, this),
    /* @__PURE__ */ jsxDEV("section", { className: "auth-card glass", children: [
      /* @__PURE__ */ jsxDEV(Brand, {}, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 14,
        columnNumber: 546
      }, this),
      /* @__PURE__ */ jsxDEV("h1", { className: "serif", style: { fontSize: 37, margin: "24px 0 0" }, children: forgot ? "A fresh start." : tab === "login" ? "Welcome back." : "Come on in." }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 14,
        columnNumber: 554
      }, this),
      /* @__PURE__ */ jsxDEV("div", { className: "muted", children: forgot ? "We\u2019ll send a reset link your way." : tab === "login" ? "Your little corner is right here." : "A place to feel a little closer." }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 14,
        columnNumber: 690
      }, this),
      !forgot && /* @__PURE__ */ jsxDEV("div", { className: "auth-tabs", children: [
        /* @__PURE__ */ jsxDEV("button", { className: tab === "login" ? "active" : "", onClick: () => {
          setTab("login");
          setStep(1);
        }, children: "Login" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 14,
          columnNumber: 885
        }, this),
        /* @__PURE__ */ jsxDEV("button", { className: tab === "join" ? "active" : "", onClick: () => {
          setTab("join");
          setStep(1);
        }, children: "Register" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 14,
          columnNumber: 988
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 14,
        columnNumber: 858
      }, this),
      authError && /* @__PURE__ */ jsxDEV("p", { className: "small", role: "alert", style: { color: "var(--orange)", marginTop: 12 }, children: authError }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 14,
        columnNumber: 1060
      }, this),
      forgot ? /* @__PURE__ */ jsxDEV("div", { className: "auth-fields", children: [
        /* @__PURE__ */ jsxDEV("div", { className: "field", children: [
          /* @__PURE__ */ jsxDEV("label", { children: "Email" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 14,
            columnNumber: 1159
          }, this),
          /* @__PURE__ */ jsxDEV("input", { className: "input", type: "email", placeholder: "you@example.com", value: forgotEmail, onChange: (event) => setForgotEmail(event.target.value) }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 14,
            columnNumber: 1179
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 14,
          columnNumber: 1136
        }, this),
        /* @__PURE__ */ jsxDEV(Btn, { kind: "primary", onClick: requestReset, children: "Send reset link" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 14,
          columnNumber: 1254
        }, this),
        /* @__PURE__ */ jsxDEV("button", { className: "filter-btn", onClick: () => setForgot(false), children: "Back to login" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 14,
          columnNumber: 1369
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 14,
        columnNumber: 1107
      }, this) : tab === "login" ? /* @__PURE__ */ jsxDEV("div", { className: "auth-fields", style: { marginTop: 19 }, children: [
        /* @__PURE__ */ jsxDEV("div", { className: "field", children: [
          /* @__PURE__ */ jsxDEV("label", { htmlFor: "loginEmail", children: "Email" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 14,
            columnNumber: 1549
          }, this),
          /* @__PURE__ */ jsxDEV("input", { className: "input", id: "loginEmail", type: "email", placeholder: "you@example.com", value: loginEmail, onChange: (event) => { setLoginEmail(event.target.value); setAuthError(""); } }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 14,
            columnNumber: 1590
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 14,
          columnNumber: 1526
        }, this),
        /* @__PURE__ */ jsxDEV("div", { className: "field", children: [
          /* @__PURE__ */ jsxDEV("label", { htmlFor: "loginPass", children: "Password" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 14,
            columnNumber: 1704
          }, this),
          /* @__PURE__ */ jsxDEV("div", { style: { position: "relative" }, children: [
            /* @__PURE__ */ jsxDEV("input", { className: "input", id: "loginPass", type: show ? "text" : "password", placeholder: "Your password", value: loginPassword, onChange: (event) => { setLoginPassword(event.target.value); setAuthError(""); } }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 14,
              columnNumber: 1782
            }, this),
            /* @__PURE__ */ jsxDEV("button", { type: "button", className: "icon-btn", style: { position: "absolute", right: 5, top: 4, boxShadow: "none" }, "aria-label": show ? "Hide password" : "Show password", "aria-pressed": show, onMouseDown: (event) => event.preventDefault(), onClick: () => setShow(!show), children: show ? /* @__PURE__ */ jsxDEV(EyeOff, { size: 17 }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 14,
              columnNumber: 2041
            }, this) : /* @__PURE__ */ jsxDEV(Eye, { size: 17 }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 14,
              columnNumber: 2061
            }, this) }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 14,
              columnNumber: 1881
            }, this)
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 14,
            columnNumber: 1747
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 14,
          columnNumber: 1681
        }, this),
        /* @__PURE__ */ jsxDEV("button", { className: "filter-btn", style: { justifySelf: "end", padding: 0 }, onClick: () => setForgot(true), children: "Forgot password?" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 14,
          columnNumber: 2099
        }, this),
        /* @__PURE__ */ jsxDEV(Btn, { kind: "primary", onClick: login, children: [
          "Login ",
          /* @__PURE__ */ jsxDEV(ArrowRight, { size: 16 }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 14,
            columnNumber: 2310
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 14,
          columnNumber: 2223
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 14,
        columnNumber: 1474
      }, this) : /* @__PURE__ */ jsxDEV(Fragment, { children: [
        /* @__PURE__ */ jsxDEV("div", { className: "stepper", children: [1, 2].map((i) => /* @__PURE__ */ jsxDEV("i", { className: step >= i ? "active" : "" }, i, false, {
          fileName: "<stdin>",
          lineNumber: 14,
          columnNumber: 2389
        }, this)) }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 14,
          columnNumber: 2348
        }, this),
        step === 1 ? /* @__PURE__ */ jsxDEV("div", { className: "auth-fields", children: [
          /* @__PURE__ */ jsxDEV("div", { className: "field", children: [
            /* @__PURE__ */ jsxDEV("label", { htmlFor: "joinName", children: "What should we call you?" }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 14,
              columnNumber: 3230
            }, this),
            /* @__PURE__ */ jsxDEV("input", { id: "joinName", className: "input", placeholder: "Your name", value: joinName, onChange: (event) => { setJoinName(event.target.value); setAuthError(""); } }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 14,
              columnNumber: 3288
            }, this)
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 14,
            columnNumber: 3207
          }, this),
          /* @__PURE__ */ jsxDEV("div", { className: "field", children: [
            /* @__PURE__ */ jsxDEV("label", { htmlFor: "myStory", children: "A line about you" }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 14,
              columnNumber: 3381
            }, this),
            /* @__PURE__ */ jsxDEV("textarea", { id: "myStory", className: "input", maxLength: "180", placeholder: "My Story (optional)", value: joinStory, onChange: (event) => setJoinStory(event.target.value) }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 14,
              columnNumber: 3430
            }, this)
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 14,
            columnNumber: 3358
          }, this),
          /* @__PURE__ */ jsxDEV("div", { children: [
            /* @__PURE__ */ jsxDEV("label", { className: "small", style: { fontWeight: 700 }, children: "You\u2019re here as\u2026" }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 14,
              columnNumber: 3533
            }, this),
            /* @__PURE__ */ jsxDEV("div", { className: "row", style: { flexWrap: "wrap", marginTop: 8 }, children: ["Mother", "Friend", "Colleague", "Partner"].map((r) => /* @__PURE__ */ jsxDEV("button", { className: "role-chip " + (roles.includes(r) ? "selected" : ""), onClick: () => setRoles(roles.includes(r) ? roles.filter((x) => x !== r) : [...roles, r]), children: r }, r, false, {
              fileName: "<stdin>",
              lineNumber: 14,
              columnNumber: 3715
            }, this)) }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 14,
              columnNumber: 3606
            }, this)
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 14,
            columnNumber: 3528
          }, this),
          /* @__PURE__ */ jsxDEV("div", { className: "field", children: [
            /* @__PURE__ */ jsxDEV("label", { htmlFor: "joinEmail", children: "Email" }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 14,
              columnNumber: 3917
            }, this),
            /* @__PURE__ */ jsxDEV("input", { id: "joinEmail", type: "email", className: "input", placeholder: "you@example.com", value: joinEmail, onChange: (event) => { setJoinEmail(event.target.value); setAuthError(""); } }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 14,
              columnNumber: 3957
            }, this)
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 14,
            columnNumber: 3894
          }, this),
          /* @__PURE__ */ jsxDEV("div", { className: "row", children: [
            /* @__PURE__ */ jsxDEV(Btn, { onClick: () => setStep(1), children: [
              /* @__PURE__ */ jsxDEV(ArrowLeft, { size: 15 }, void 0, false, {
                fileName: "<stdin>",
                lineNumber: 14,
                columnNumber: 4098
              }, this),
              " Back"
            ] }, void 0, true, {
              fileName: "<stdin>",
              lineNumber: 14,
              columnNumber: 4068
            }, this),
            /* @__PURE__ */ jsxDEV(Btn, { kind: "primary", onClick: continueRegistration, children: [
              "Next ",
              /* @__PURE__ */ jsxDEV(ArrowRight, { size: 15 }, void 0, false, {
                fileName: "<stdin>",
                lineNumber: 14,
                columnNumber: 4181
              }, this)
            ] }, void 0, true, {
              fileName: "<stdin>",
              lineNumber: 14,
              columnNumber: 4131
            }, this)
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 14,
            columnNumber: 4047
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 14,
          columnNumber: 3178
        }, this) : /* @__PURE__ */ jsxDEV("div", { className: "auth-fields", children: [
          /* @__PURE__ */ jsxDEV("div", { className: "field", children: [
            /* @__PURE__ */ jsxDEV("label", { htmlFor: "newPassword", children: "Choose a password" }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 14,
              columnNumber: 4275
            }, this),
            /* @__PURE__ */ jsxDEV("div", { style: { position: "relative" }, children: [
              /* @__PURE__ */ jsxDEV("input", { className: "input", id: "newPassword", type: joinPasswordVisible ? "text" : "password", placeholder: "At least 8 characters", value: joinPassword, onChange: (event) => { setJoinPassword(event.target.value); setAuthError(""); } }, void 0, false, {
                fileName: "<stdin>",
                lineNumber: 14,
                columnNumber: 4329
              }, this),
              /* @__PURE__ */ jsxDEV("button", { type: "button", className: "icon-btn", style: { position: "absolute", right: 5, top: 4, boxShadow: "none" }, "aria-label": joinPasswordVisible ? "Hide password" : "Show password", "aria-pressed": joinPasswordVisible, onMouseDown: (event) => event.preventDefault(), onClick: () => setJoinPasswordVisible(!joinPasswordVisible), children: joinPasswordVisible ? /* @__PURE__ */ jsxDEV(EyeOff, { size: 17 }, void 0, false, void 0, this) : /* @__PURE__ */ jsxDEV(Eye, { size: 17 }, void 0, false, void 0, this) }, void 0, false, void 0, this)
            ] }, void 0, true, void 0, this)
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 14,
            columnNumber: 4252
          }, this),
          /* @__PURE__ */ jsxDEV("div", { className: "field", children: [
            /* @__PURE__ */ jsxDEV("label", { htmlFor: "confirmPassword", children: "Confirm your password" }, void 0, false, void 0, this),
            /* @__PURE__ */ jsxDEV("div", { style: { position: "relative" }, children: [
              /* @__PURE__ */ jsxDEV("input", { className: "input", id: "confirmPassword", type: joinConfirmPasswordVisible ? "text" : "password", placeholder: "Repeat your password", value: joinConfirmPassword, onChange: (event) => { setJoinConfirmPassword(event.target.value); setAuthError(""); } }, void 0, false, void 0, this),
              /* @__PURE__ */ jsxDEV("button", { type: "button", className: "icon-btn", style: { position: "absolute", right: 5, top: 4, boxShadow: "none" }, "aria-label": joinConfirmPasswordVisible ? "Hide confirm password" : "Show confirm password", "aria-pressed": joinConfirmPasswordVisible, onMouseDown: (event) => event.preventDefault(), onClick: () => setJoinConfirmPasswordVisible(!joinConfirmPasswordVisible), children: joinConfirmPasswordVisible ? /* @__PURE__ */ jsxDEV(EyeOff, { size: 17 }, void 0, false, void 0, this) : /* @__PURE__ */ jsxDEV(Eye, { size: 17 }, void 0, false, void 0, this) }, void 0, false, void 0, this)
            ] }, void 0, true, void 0, this)
          ] }, void 0, true, void 0, this),
          /* @__PURE__ */ jsxDEV(Btn, { kind: "primary", onClick: register, children: [
            "Join FeelTok ",
            /* @__PURE__ */ jsxDEV(Sparkles, { size: 16 }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 14,
              columnNumber: 4536
            }, this)
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 14,
            columnNumber: 4430
          }, this),
          /* @__PURE__ */ jsxDEV("button", { className: "filter-btn", onClick: () => setStep(1), children: "Back to your details" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 14,
            columnNumber: 4563
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 14,
          columnNumber: 4223
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 14,
        columnNumber: 2346
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 14,
      columnNumber: 509
    }, this)
  ] }, void 0, true, {
    fileName: "<stdin>",
    lineNumber: 14,
    columnNumber: 453
  }, this);
}
function App() {
  let [path, setPath] = useState(location.pathname.replace(/\/+$/, "") || "/"), [toastText, setToastText] = useState(""), [account, setAccount] = useState(null), [accountLoading, setAccountLoading] = useState(true), [accountError, setAccountError] = useState("");
  let toast = (x) => setToastText(x);
  const updateAccount = (user) => { setAccount(user || null); setAccountLoading(false); setAccountError(""); };
  const clearAccount = () => { setAccount(null); setAccountLoading(false); setAccountError(""); };
  useEffect(() => {
    if (["/", "/index.html", "/auth"].includes(path)) { clearAccount(); return undefined; }
    let active = true;
    getAuthenticatedUserResult().then((result) => {
      if (!active) return;
      if (result.error) {
        clearAccount();
        if (!["AUTH_REQUIRED", "SESSION_EXPIRED", "SESSION_REVOKED", "AUTH_INVALID"].includes(result.error.code)) setAccountError(result.error.message || "Account information is unavailable.");
        return;
      }
      updateAccount(result.data?.user || null);
    }).catch(() => { if (!active) return; clearAccount(); setAccountError("Unable to load account information."); });
    return () => { active = false; };
  }, [path]);
  useEffect(() => {
    let f = () => setPath(location.pathname.replace(/\/+$/, "") || "/");
    addEventListener("popstate", f);
    return () => removeEventListener("popstate", f);
  }, []);
  if (path === "/" || path === "/index.html") return /* @__PURE__ */ jsxDEV("div", { className: "app", children: [
    /* @__PURE__ */ jsxDEV(Landing, {}, void 0, false, {
      fileName: "<stdin>",
      lineNumber: 15,
      columnNumber: 373
    }, this),
    toastText && /* @__PURE__ */ jsxDEV(Toast, { text: toastText, close: () => setToastText("") }, void 0, false, {
      fileName: "<stdin>",
      lineNumber: 15,
      columnNumber: 395
    }, this)
  ] }, void 0, true, {
    fileName: "<stdin>",
    lineNumber: 15,
    columnNumber: 352
  }, this);
  if (path === "/auth") return /* @__PURE__ */ jsxDEV("div", { className: "app", children: [
    /* @__PURE__ */ jsxDEV(Auth, { toast, onAuthenticated: updateAccount }, void 0, false, {
      fileName: "<stdin>",
      lineNumber: 15,
      columnNumber: 503
    }, this),
    toastText && /* @__PURE__ */ jsxDEV(Toast, { text: toastText, close: () => setToastText("") }, void 0, false, {
      fileName: "<stdin>",
      lineNumber: 15,
      columnNumber: 536
    }, this)
  ] }, void 0, true, {
    fileName: "<stdin>",
    lineNumber: 15,
    columnNumber: 482
  }, this);
  if (path === "/admin" || path === "/admin/activities") return path === "/admin" ? /* @__PURE__ */ jsxDEV(AdminDashboard, {}, void 0, false, {
    fileName: "<stdin>",
    lineNumber: 15,
    columnNumber: 668
  }, this) : /* @__PURE__ */ jsxDEV(AdminActivities, {}, void 0, false, {
    fileName: "<stdin>",
    lineNumber: 15,
    columnNumber: 686
  }, this);
  let content = path === "/dashboard" ? /* @__PURE__ */ jsxDEV(SocialDashboard, { toast }, void 0, false, {
    fileName: "<stdin>",
    lineNumber: 15,
    columnNumber: 737
  }, this) : path === "/timeline" ? /* @__PURE__ */ jsxDEV(SocialTimeline, { toast }, void 0, false, {
    fileName: "<stdin>",
    lineNumber: 15,
    columnNumber: 789
  }, this) : path === "/chat" ? /* @__PURE__ */ jsxDEV(FeatureChat, {}, void 0, false, {
    fileName: "<stdin>",
    lineNumber: 15,
    columnNumber: 836
  }, this) : path === "/invite" ? /* @__PURE__ */ jsxDEV(Invite, { toast }, void 0, false, {
    fileName: "<stdin>",
    lineNumber: 15,
    columnNumber: 868
  }, this) : path === "/profile" ? /* @__PURE__ */ jsxDEV(ProfilePage, { onAccountChange: updateAccount }, void 0, false, {
    fileName: "<stdin>",
    lineNumber: 15,
    columnNumber: 910
  }, this) : path === "/settings" ? /* @__PURE__ */ jsxDEV(SettingsPage, { onAccountChange: updateAccount, onLogout: clearAccount }, void 0, false, {
    fileName: "<stdin>",
    lineNumber: 15,
    columnNumber: 933
  }, this) : path === "/mindfulness" ? /* @__PURE__ */ jsxDEV(Mindfulness, { toast }, void 0, false, {
    fileName: "<stdin>",
    lineNumber: 15,
    columnNumber: 957
  }, this) : path === "/calendar" ? /* @__PURE__ */ jsxDEV(Calendar, {}, void 0, false, {
    fileName: "<stdin>",
    lineNumber: 15,
    columnNumber: 1005
  }, this) : path === "/notifications" ? /* @__PURE__ */ jsxDEV(Notifications, {}, void 0, false, {
    fileName: "<stdin>",
    lineNumber: 15,
    columnNumber: 1041
  }, this) : /* @__PURE__ */ jsxDEV(Dashboard, { toast }, void 0, false, {
    fileName: "<stdin>",
    lineNumber: 15,
    columnNumber: 1058
  }, this);
  return /* @__PURE__ */ jsxDEV("div", { className: "app", children: [
    /* @__PURE__ */ jsxDEV(Shell, { path, account, accountLoading, accountError, children: content }, void 0, false, {
      fileName: "<stdin>",
      lineNumber: 15,
      columnNumber: 1113
    }, this),
    toastText && /* @__PURE__ */ jsxDEV(Toast, { text: toastText, close: () => setToastText("") }, void 0, false, {
      fileName: "<stdin>",
      lineNumber: 15,
      columnNumber: 1161
    }, this)
  ] }, void 0, true, {
    fileName: "<stdin>",
    lineNumber: 15,
    columnNumber: 1092
  }, this);
}
createRoot(document.getElementById("root")).render(/* @__PURE__ */ jsxDEV(App, {}, void 0, false, {
  fileName: "<stdin>",
  lineNumber: 15,
  columnNumber: 1274
}));
