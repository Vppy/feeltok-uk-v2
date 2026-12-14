import { Fragment, jsxDEV } from "react/jsx-dev-runtime";
import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Activity, ArrowLeft, ArrowRight, BookOpen, Bell, CalendarDays, Check, CheckCheck, ChevronDown, ChevronRight, Copy, Heart, Home, Image, Lock, Mail, MessageCircle, MoreHorizontal, Plus, Send, Settings, Shield, Smile, Star, Sun, User, Users, Wind, X, Eye, EyeOff, Gift, Link2, HandHeart, RotateCw, Trash2, Download, Sparkles } from "lucide-react";
import { apiRequest, assetUrl, getAuthenticatedUserResult, sendFeeling } from "./lib/api.js";
import Mindfulness from "./components/mindfulness.jsx";
import Calendar from "./components/calendar.jsx";
import Notifications, { NotificationBell } from "./components/notifications.jsx";
import { AdminDashboard, AdminActivities, AdminUsers } from "./components/admin.jsx";
import SocialTimeline from "./components/timeline.jsx?friend-selector-v3";
import StoriesPage from "./components/stories.jsx?stories-page-v1";


import FeatureChat from "./components/chat-system.jsx";
import SocialDashboard from "./components/social-dashboard.jsx";
import ProfilePage from "./components/profile-page.jsx";
import SettingsPage from "./components/settings-page.jsx";
import Avatar from "./components/avatar.jsx";
import InvitePage from "./components/invite-page.jsx";
const emotions = [{ name: "Love", key: "love", icon: Heart, desc: "Let someone know they matter." }, { name: "Gratitude", key: "gratitude", icon: Sun, desc: "Notice the good, and say it." }, { name: "Apology", key: "apology", icon: Wind, desc: "Make room for a softer start." }, { name: "Appreciation", key: "appreciation", icon: Star, desc: "Celebrate the little things." }, { name: "Mindfulness", key: "mindfulness", icon: Sparkles, desc: "Pause, breathe, be here." }, { name: "Thank You", key: "thanks", icon: HandHeart, desc: "Send a little warmth back." }], nav = [["/dashboard", "Home", Home], ["/timeline", "Timeline", Activity], ["/stories", "Stories", BookOpen], ["/chat", "Messages", MessageCircle], ["/mindfulness", "Mindfulness", Wind], ["/calendar", "Calendar", CalendarDays], ["/invite", "Invite a friend", Users], ["/profile", "My profile", User]];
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
      /* @__PURE__ */ jsxDEV("nav", { className: "side-nav", children: nav.map(([href, label, I]) => /* @__PURE__ */ jsxDEV("a", { href, className: "side-link " + (path === href || href === "/stories" && path.startsWith("/stories/") ? "active" : ""), onClick: link, children: [
        /* @__PURE__ */ jsxDEV(I, {}, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 7,
          columnNumber: 288
        }, this),
        label,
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
    /* @__PURE__ */ jsxDEV("nav", { className: "mobile-bar glass", children: nav.map(([href, label, I]) => /* @__PURE__ */ jsxDEV("a", { href, className: path === href || href === "/stories" && path.startsWith("/stories/") ? "active" : "", onClick: link, children: [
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
function Auth({ toast, onAuthenticated }) {
  let [tab, setTab] = useState(new URLSearchParams(location.search).has("join") ? "join" : "login"), [step, setStep] = useState(1), [show, setShow] = useState(false), [forgot, setForgot] = useState(false), [roles, setRoles] = useState(["Friend"]), [loginEmail, setLoginEmail] = useState(""), [loginPassword, setLoginPassword] = useState(""), [forgotEmail, setForgotEmail] = useState(""), [joinName, setJoinName] = useState(""), [joinStory, setJoinStory] = useState(""), [joinEmail, setJoinEmail] = useState(""), [joinPassword, setJoinPassword] = useState(""), [joinConfirmPassword, setJoinConfirmPassword] = useState(""), [joinPasswordVisible, setJoinPasswordVisible] = useState(false), [joinConfirmPasswordVisible, setJoinConfirmPasswordVisible] = useState(false), [authError, setAuthError] = useState(""), [deactivatedEmail, setDeactivatedEmail] = useState("");
  useEffect(() => {
    setShow(false);
    setJoinPasswordVisible(false);
    setJoinConfirmPasswordVisible(false);
    setDeactivatedEmail("");
  }, [tab, step, forgot]);
  const login = async () => {
    const email = loginEmail.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !loginPassword) return setAuthError("Enter your email address and password.");
    const result = await apiRequest("/auth/login", { method: "POST", body: { email, password: loginPassword } });
    if (result.error) {
      if (result.error.code === "ACCOUNT_DEACTIVATED") setDeactivatedEmail(email);
      return setAuthError(result.error.message);
    }
    setDeactivatedEmail("");
    onAuthenticated?.(result.data?.user);
    setAuthError("");
    go("/dashboard");
    toast("Welcome back.");
  };
  const reactivate = async () => {
    if (!deactivatedEmail) return;
    const result = await apiRequest("/auth/reactivate", { method: "POST", body: { email: deactivatedEmail, password: loginPassword } });
    if (result.error) return setAuthError(result.error.message);
    setDeactivatedEmail("");
    setAuthError("");
    onAuthenticated?.(result.data?.user);
    go("/dashboard");
    toast("Your account is active again.");
  };
  const register = async () => {
    const email = joinEmail.trim().toLowerCase();
    if (!joinName.trim()) return setAuthError("Enter your name to continue.");
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return setAuthError("Enter a valid email address.");
    if (joinPassword.length < 8) return setAuthError("Use at least 8 characters for your password.");
    if (joinPassword !== joinConfirmPassword) return setAuthError("The passwords do not match.");
    const inviteToken = new URLSearchParams(location.search).get("invite");
    const result = await apiRequest("/auth/register", { method: "POST", body: { name: joinName.trim(), story: joinStory, email, password: joinPassword, ...(inviteToken ? { inviteToken } : {}) } });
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
      deactivatedEmail && /* @__PURE__ */ jsxDEV(Btn, { kind: "primary", onClick: reactivate, children: "Reactivate account" }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 14,
        columnNumber: 1061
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
function AuthLinkFlow({ toast }) {
  const params = new URLSearchParams(location.search);
  const resetToken = params.get("reset");
  const verifyToken = params.get("verify");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(Boolean(verifyToken));
  useEffect(() => {
    if (!verifyToken) return undefined;
    let active = true;
    apiRequest("/auth/verify-email", { method: "POST", body: { token: verifyToken } }).then((result) => {
      if (!active) return;
      setBusy(false);
      if (result.error) setError(result.error.message);
      else setMessage("Email confirmed. You can sign in with your new address.");
    });
    return () => { active = false; };
  }, [verifyToken]);
  const submitReset = async () => {
    if (password.length < 8) return setError("Use at least 8 characters for your password.");
    if (password !== confirm) return setError("The passwords do not match.");
    setBusy(true);
    const result = await apiRequest("/auth/reset-password", { method: "POST", body: { token: resetToken, password } });
    setBusy(false);
    if (result.error) return setError(result.error.message);
    toast("Password updated. Please sign in.");
    go("/auth");
  };
  return React.createElement("div", { className: "auth-wrap" },
    React.createElement("section", { className: "auth-card glass" },
      React.createElement(Brand),
      React.createElement("h1", { className: "serif", style: { fontSize: 37, margin: "24px 0 0" } }, verifyToken ? "Confirm your address." : "Choose a new password."),
      error && React.createElement("p", { className: "small", role: "alert", style: { color: "var(--orange)", marginTop: 12 } }, error),
      message && React.createElement("p", { className: "muted", role: "status" }, message),
      busy ? React.createElement("div", { className: "muted", style: { marginTop: 18 } }, "Just a moment…") : verifyToken
        ? React.createElement("div", { className: "auth-fields", style: { marginTop: 19 } },
          React.createElement("button", { className: "filter-btn", onClick: () => go("/auth") }, "Back to login"))
        : React.createElement("div", { className: "auth-fields", style: { marginTop: 19 } },
          React.createElement("div", { className: "field" },
            React.createElement("label", { htmlFor: "newPassword" }, "New password"),
            React.createElement("input", { className: "input", id: "newPassword", type: "password", value: password, onChange: (event) => setPassword(event.target.value) })),
          React.createElement("div", { className: "field" },
            React.createElement("label", { htmlFor: "confirmPassword" }, "Confirm password"),
            React.createElement("input", { className: "input", id: "confirmPassword", type: "password", value: confirm, onChange: (event) => setConfirm(event.target.value) })),
          React.createElement(Btn, { kind: "primary", onClick: submitReset }, "Update password")))
  );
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
  if (path === "/auth" && (new URLSearchParams(location.search).has("reset") || new URLSearchParams(location.search).has("verify"))) return /* @__PURE__ */ jsxDEV("div", { className: "app", children: [
    /* @__PURE__ */ jsxDEV(AuthLinkFlow, { toast }, void 0, false, {
      fileName: "<stdin>",
      lineNumber: 15,
      columnNumber: 480
    }, this),
    toastText && /* @__PURE__ */ jsxDEV(Toast, { text: toastText, close: () => setToastText("") }, void 0, false, {
      fileName: "<stdin>",
      lineNumber: 15,
      columnNumber: 482
    }, this)
  ] }, void 0, true, {
    fileName: "<stdin>",
    lineNumber: 15,
    columnNumber: 460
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
  if (path === "/admin" || path === "/admin/activities" || path === "/admin/users") return path === "/admin" ? /* @__PURE__ */ jsxDEV(AdminDashboard, {}, void 0, false, {
    fileName: "<stdin>",
    lineNumber: 15,
    columnNumber: 668
  }, this) : path === "/admin/activities" ? /* @__PURE__ */ jsxDEV(AdminActivities, {}, void 0, false, {
    fileName: "<stdin>",
    lineNumber: 15,
    columnNumber: 686
  }, this) : /* @__PURE__ */ jsxDEV(AdminUsers, {}, void 0, false, {
    fileName: "<stdin>",
    lineNumber: 15,
    columnNumber: 700
  }, this);
  let content = path === "/dashboard" ? /* @__PURE__ */ jsxDEV(SocialDashboard, { toast }, void 0, false, {
    fileName: "<stdin>",
    lineNumber: 15,
    columnNumber: 737
  }, this) : path === "/timeline" ? /* @__PURE__ */ jsxDEV(SocialTimeline, { toast }, void 0, false, {
    fileName: "<stdin>",
    lineNumber: 15,
    columnNumber: 789
  }, this) : path.startsWith("/stories/") || path === "/stories" ? React.createElement(StoriesPage, { toast, user: account }) : path === "/chat" ? /* @__PURE__ */ jsxDEV(FeatureChat, { toast }, void 0, false, {
    fileName: "<stdin>",
    lineNumber: 15,
    columnNumber: 836
  }, this) : path === "/invite" ? /* @__PURE__ */ jsxDEV(InvitePage, { toast }, void 0, false, {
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
  }, this) : path === "/mindfulness" ? /* @__PURE__ */ jsxDEV(Mindfulness, { toast, name: account?.name || "" }, void 0, false, {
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
  }, this) : /* @__PURE__ */ jsxDEV(SocialDashboard, { toast }, void 0, false, {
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
