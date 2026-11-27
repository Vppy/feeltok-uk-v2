import { Fragment, jsxDEV } from "react/jsx-dev-runtime";
import React, { useState } from "react";
import { Check, ChevronRight, Edit3, Forward, Heart, Image, MoreHorizontal, Plus, Send, Trash2, X } from "lucide-react";
import { sendFeeling } from "../lib/api.ts";
const moods = [["Love", "love", "\u2665", "#A2646A"], ["Gratitude", "gratitude", "\u2726", "#D6B294"], ["Apology", "apology", "\u25CC", "#F3C4C6"], ["Appreciation", "appreciation", "\u273F", "#C9868D"], ["Mindfulness", "mindfulness", "\u2727", "#B89A7A"], ["Thank You", "thanks", "\u2661", "#E6A4A8"]], friends = ["Amelia Rose", "Jonah Chen", "Lena Morales", "The Sunday Crew"];
const demos = [{ id: "d1", type: "Love", from: "Amelia Rose", to: "Maya Chen", message: "Thinking of you, always. I\u2019m so glad we found our way back to each other.", time: "2 hours ago", direction: "received", date: Date.now() - 72e5 }, { id: "d2", type: "Gratitude", from: "Maya Chen", to: "Jonah Chen", message: "Thank you for making the long drive feel like no time at all.", time: "Yesterday", direction: "sent", date: Date.now() - 864e5 }, { id: "d3", type: "Appreciation", from: "Jonah Chen", to: "Maya Chen", message: "You make even the ordinary days feel a little brighter.", time: "Monday", direction: "received", date: Date.now() - 1728e5 }, { id: "d4", type: "Mindfulness", from: "Maya Chen", to: "Amelia Rose", message: "A gentle reminder to take a breath. You don\u2019t have to do it all today.", time: "Sunday", direction: "sent", date: Date.now() - 2592e5 }, { id: "d5", type: "Apology", from: "Amelia Rose", to: "Maya Chen", message: "I\u2019m sorry I disappeared when things got hard. I\u2019m here now.", time: "May 14", direction: "received", date: Date.now() - 432e6 }];
function initial() {
  try {
    return JSON.parse(localStorage.getItem("feel-activities") || "null") || demos;
  } catch {
    return demos;
  }
}
function Glyph({ name }) {
  let m = moods.find((x) => x[0] === name) || moods[0];
  return /* @__PURE__ */ jsxDEV("span", { className: "glyph " + m[1], style: { background: m[3] + "25", color: m[3] }, children: m[2] }, void 0, false, {
    fileName: "<stdin>",
    lineNumber: 2,
    columnNumber: 1498
  }, this);
}
function go(p) {
  history.pushState({}, "", p);
  dispatchEvent(new PopStateEvent("popstate"));
}
async function upload(file) {
  try {
    if (window.websim?.upload) return await window.websim.upload(file);
  } catch {
  }
  return await new Promise((resolve) => {
    let r = new FileReader();
    r.onload = () => resolve(r.result);
    r.readAsDataURL(file);
  });
}
function SocialTimeline({ toast }) {
  const [posts, setPosts] = useState(initial), [filter, setFilter] = useState("All"), [mood, setMood] = useState("Love"), [emotion, setEmotion] = useState("All"), [compose, setCompose] = useState(false), [message, setMessage] = useState(""), [audience, setAudience] = useState("All friends"), [recipient, setRecipient] = useState(friends[0]), [selected, setSelected] = useState([]), [photo, setPhoto] = useState(""), [menu, setMenu] = useState(""), [edit, setEdit] = useState(null);
  const own = (p) => p.from === "Maya Chen";
  const list = posts.filter((p) => (filter === "All" || (filter === "Sent" ? own(p) : !own(p))) && (emotion === "All" || p.type === emotion));
  const save = (next) => {
    setPosts(next);
    localStorage.setItem("feel-activities", JSON.stringify(next));
  };
  const publish = async () => {
    if (!message.trim()) return toast?.("Add a few words before sharing");
    let target = audience === "One friend" ? recipient : audience === "Selected friends" ? selected.join(", ") : audience === "Specific group" ? "The Sunday Crew" : "All friends";
    let item = { id: "post-" + Date.now(), type: mood, from: "Maya Chen", to: target, message: message.trim(), image: photo, audience, selected, direction: "sent", time: "Just now", date: Date.now() };
    try {
      await sendFeeling({ emotion: mood, message: item.message, recipient: target });
    } catch {
    }
    save([item, ...posts]);
    setMessage("");
    setPhoto("");
    setCompose(false);
    toast?.("Your feeling was shared with care");
  };
  const change = (id, patch) => save(posts.map((p) => p.id === id ? { ...p, ...patch } : p));
  return /* @__PURE__ */ jsxDEV("div", { className: "social-timeline", children: [
    /* @__PURE__ */ jsxDEV("header", { className: "page-head", children: [
      /* @__PURE__ */ jsxDEV("div", { children: [
        /* @__PURE__ */ jsxDEV("div", { className: "eyebrow orange", children: "A record of reaching out" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 1490
        }, this),
        /* @__PURE__ */ jsxDEV("h1", { className: "page-title serif", children: "Your timeline" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 1552
        }, this),
        /* @__PURE__ */ jsxDEV("span", { className: "muted", children: "Little moments that made a difference." }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 1603
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 1485
      }, this),
      /* @__PURE__ */ jsxDEV("button", { className: "btn btn-primary", onClick: () => setCompose(!compose), children: [
        /* @__PURE__ */ jsxDEV(Plus, { size: 16 }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 1749
        }, this),
        " Share a feeling"
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 1678
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 3,
      columnNumber: 1455
    }, this),
    compose && /* @__PURE__ */ jsxDEV("section", { className: "timeline-compose neu-raised", children: [
      /* @__PURE__ */ jsxDEV("div", { className: "between", children: [
        /* @__PURE__ */ jsxDEV("div", { children: [
          /* @__PURE__ */ jsxDEV("span", { className: "eyebrow", children: "A moment from you" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 1889
          }, this),
          /* @__PURE__ */ jsxDEV("h2", { className: "serif", children: "Share something real." }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 1939
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 1884
        }, this),
        /* @__PURE__ */ jsxDEV("button", { className: "icon-btn", "aria-label": "Close composer", onClick: () => setCompose(false), children: /* @__PURE__ */ jsxDEV(X, { size: 17 }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 2082
        }, this) }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 1993
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 1859
      }, this),
      /* @__PURE__ */ jsxDEV("div", { className: "emotion-select", children: moods.map((m) => /* @__PURE__ */ jsxDEV("button", { className: mood === m[0] ? "selected" : "", onClick: () => setMood(m[0]), children: [
        /* @__PURE__ */ jsxDEV(Glyph, { name: m[0] }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 2242
        }, this),
        m[0]
      ] }, m[0], true, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 2157
      }, this)) }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 2111
      }, this),
      /* @__PURE__ */ jsxDEV("textarea", { className: "input timeline-message", "aria-label": "Write your post", maxLength: 1200, value: message, onChange: (e) => setMessage(e.target.value), placeholder: "Write a little something\u2026" }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 2285
      }, this),
      /* @__PURE__ */ jsxDEV("div", { className: "timeline-compose-bottom", children: [
        /* @__PURE__ */ jsxDEV("label", { className: "field audience-field", children: [
          /* @__PURE__ */ jsxDEV("span", { children: "Share with" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 2555
          }, this),
          /* @__PURE__ */ jsxDEV("select", { className: "input", value: audience, onChange: (e) => setAudience(e.target.value), children: ["All friends", "Selected friends", "One friend", "Specific group"].map((x) => /* @__PURE__ */ jsxDEV("option", { children: x }, x, false, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 2736
          }, this)) }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 2578
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 2515
        }, this),
        audience === "One friend" && /* @__PURE__ */ jsxDEV("label", { className: "field audience-field", children: [
          /* @__PURE__ */ jsxDEV("span", { children: "Friend" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 2849
          }, this),
          /* @__PURE__ */ jsxDEV("select", { className: "input", value: recipient, onChange: (e) => setRecipient(e.target.value), children: friends.slice(0, 3).map((x) => /* @__PURE__ */ jsxDEV("option", { children: x }, x, false, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 2982
          }, this)) }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 2868
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 2809
        }, this),
        audience === "Selected friends" && /* @__PURE__ */ jsxDEV("div", { className: "friend-picks", children: friends.slice(0, 3).map((x) => /* @__PURE__ */ jsxDEV("label", { children: [
          /* @__PURE__ */ jsxDEV("input", { type: "checkbox", checked: selected.includes(x), onChange: () => setSelected(selected.includes(x) ? selected.filter((y) => y !== x) : [...selected, x]) }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 3134
          }, this),
          x
        ] }, x, true, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 3119
        }, this)) }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 3062
        }, this),
        audience === "Specific group" && /* @__PURE__ */ jsxDEV("span", { className: "pill neu-inset", children: "The Sunday Crew" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 3330
        }, this),
        /* @__PURE__ */ jsxDEV("div", { className: "compose-actions", children: [
          /* @__PURE__ */ jsxDEV("label", { className: "icon-btn upload-trigger", "aria-label": "Attach a photo", children: [
            /* @__PURE__ */ jsxDEV(Image, { size: 18 }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 3,
              columnNumber: 3490
            }, this),
            /* @__PURE__ */ jsxDEV("input", { type: "file", accept: "image/*", onChange: async (e) => {
              let f = e.target.files?.[0];
              if (f) {
                setPhoto(await upload(f));
                e.target.value = "";
              }
            } }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 3,
              columnNumber: 3508
            }, this)
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 3419
          }, this),
          /* @__PURE__ */ jsxDEV("button", { className: "btn btn-primary", onClick: publish, children: [
            /* @__PURE__ */ jsxDEV(Send, { size: 15 }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 3,
              columnNumber: 3706
            }, this),
            " Publish"
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 3652
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 3386
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 2474
      }, this),
      photo && /* @__PURE__ */ jsxDEV("div", { className: "attachment-preview", children: [
        /* @__PURE__ */ jsxDEV("img", { src: photo, alt: "Selected post attachment" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 3796
        }, this),
        /* @__PURE__ */ jsxDEV("button", { className: "icon-btn", "aria-label": "Remove image", onClick: () => setPhoto(""), children: /* @__PURE__ */ jsxDEV(X, { size: 15 }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 3927
        }, this) }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 3845
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 3760
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 3,
      columnNumber: 1810
    }, this),
    /* @__PURE__ */ jsxDEV("div", { className: "timeline-toolbar", children: [
      /* @__PURE__ */ jsxDEV("div", { className: "filter-row", children: ["All", "Sent", "Received"].map((x) => /* @__PURE__ */ jsxDEV("button", { className: "filter-btn " + (filter === x ? "active" : ""), onClick: () => setFilter(x), children: x }, x, false, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 4064
      }, this)) }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 4002
      }, this),
      /* @__PURE__ */ jsxDEV("select", { className: "input", style: { width: "auto", padding: "9px 14px" }, value: emotion, onChange: (e) => setEmotion(e.target.value), "aria-label": "Filter by emotion", children: [
        /* @__PURE__ */ jsxDEV("option", { value: "All", children: "All emotions" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 4334
        }, this),
        moods.map((m) => /* @__PURE__ */ jsxDEV("option", { children: m[0] }, m[0], false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 4389
        }, this))
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 4178
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 3,
      columnNumber: 3968
    }, this),
    /* @__PURE__ */ jsxDEV("div", { className: "timeline-list", children: list.map((p) => /* @__PURE__ */ jsxDEV("article", { className: "timeline-card neu-raised", children: [
      /* @__PURE__ */ jsxDEV("div", { className: "between", children: [
        /* @__PURE__ */ jsxDEV("div", { className: "row", children: [
          /* @__PURE__ */ jsxDEV(Glyph, { name: p.type }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 4587
          }, this),
          /* @__PURE__ */ jsxDEV("div", { children: [
            /* @__PURE__ */ jsxDEV("b", { children: [
              own(p) ? "You shared" : "A feeling from " + p.from,
              " \xB7 ",
              p.type
            ] }, void 0, true, {
              fileName: "<stdin>",
              lineNumber: 3,
              columnNumber: 4614
            }, this),
            /* @__PURE__ */ jsxDEV("div", { className: "timeline-meta", children: [
              p.from,
              " \u2192 ",
              p.to,
              " \xB7 ",
              p.time,
              " ",
              /* @__PURE__ */ jsxDEV("span", { className: "audience-pill", children: p.audience || "Friends" }, void 0, false, {
                fileName: "<stdin>",
                lineNumber: 3,
                columnNumber: 4738
              }, this)
            ] }, void 0, true, {
              fileName: "<stdin>",
              lineNumber: 3,
              columnNumber: 4678
            }, this)
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 4609
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 4566
        }, this),
        /* @__PURE__ */ jsxDEV("div", { className: "post-menu-wrap", children: [
          /* @__PURE__ */ jsxDEV("button", { className: "icon-btn", "aria-label": "Post actions", onClick: () => setMenu(menu === p.id ? "" : p.id), children: /* @__PURE__ */ jsxDEV(MoreHorizontal, { size: 18 }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 4948
          }, this) }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 4850
          }, this),
          menu === p.id && /* @__PURE__ */ jsxDEV("div", { className: "post-menu", children: [
            own(p) && /* @__PURE__ */ jsxDEV(Fragment, { children: [
              /* @__PURE__ */ jsxDEV("button", { onClick: () => {
                setEdit(p.id);
                setMenu("");
              }, children: [
                /* @__PURE__ */ jsxDEV(Edit3, { size: 14 }, void 0, false, {
                  fileName: "<stdin>",
                  lineNumber: 3,
                  columnNumber: 5086
                }, this),
                " Edit post"
              ] }, void 0, true, {
                fileName: "<stdin>",
                lineNumber: 3,
                columnNumber: 5036
              }, this),
              /* @__PURE__ */ jsxDEV("button", { onClick: () => {
                save(posts.filter((x) => x.id !== p.id));
                setMenu("");
              }, children: [
                /* @__PURE__ */ jsxDEV(Trash2, { size: 14 }, void 0, false, {
                  fileName: "<stdin>",
                  lineNumber: 3,
                  columnNumber: 5194
                }, this),
                " Delete post"
              ] }, void 0, true, {
                fileName: "<stdin>",
                lineNumber: 3,
                columnNumber: 5123
              }, this)
            ] }, void 0, true, {
              fileName: "<stdin>",
              lineNumber: 3,
              columnNumber: 5034
            }, this),
            /* @__PURE__ */ jsxDEV("button", { onClick: () => {
              navigator.clipboard?.writeText(p.message);
              setMenu("");
              toast?.("Message copied");
            }, children: [
              /* @__PURE__ */ jsxDEV(Forward, { size: 14 }, void 0, false, {
                fileName: "<stdin>",
                lineNumber: 3,
                columnNumber: 5342
              }, this),
              " Copy message"
            ] }, void 0, true, {
              fileName: "<stdin>",
              lineNumber: 3,
              columnNumber: 5238
            }, this)
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 4998
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 4818
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 4541
      }, this),
      edit === p.id ? /* @__PURE__ */ jsxDEV("div", { className: "post-edit", children: [
        /* @__PURE__ */ jsxDEV("textarea", { className: "input", defaultValue: p.message, id: "post-edit-" + p.id }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 5443
        }, this),
        /* @__PURE__ */ jsxDEV("div", { className: "row", children: [
          /* @__PURE__ */ jsxDEV("button", { className: "btn btn-soft", onClick: () => setEdit(null), children: "Cancel" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 5541
          }, this),
          /* @__PURE__ */ jsxDEV("button", { className: "btn btn-primary", onClick: () => {
            change(p.id, { message: document.getElementById("post-edit-" + p.id).value });
            setEdit(null);
          }, children: "Save changes" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 5617
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 5520
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 5416
      }, this) : /* @__PURE__ */ jsxDEV("p", { className: "timeline-msg", children: [
        "\u201C",
        p.message,
        "\u201D"
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 5789
      }, this),
      p.image && /* @__PURE__ */ jsxDEV("img", { className: "post-image", src: p.image, alt: "Shared moment" }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 5845
      }, this),
      /* @__PURE__ */ jsxDEV("div", { className: "timeline-actions", children: [
        /* @__PURE__ */ jsxDEV("div", { className: "reaction-strip", children: moods.map((m) => /* @__PURE__ */ jsxDEV("button", { "aria-label": "React " + m[0], title: m[0], className: p.reaction === m[0] ? "reacted" : "", onClick: () => change(p.id, { reaction: p.reaction === m[0] ? "" : m[0] }), children: /* @__PURE__ */ jsxDEV(Glyph, { name: m[0] }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 6155
        }, this) }, m[0], false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 5989
        }, this)) }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 5943
        }, this),
        !own(p) && /* @__PURE__ */ jsxDEV("button", { className: "btn btn-soft", onClick: () => change(p.id, { acknowledged: !p.acknowledged }), children: [
          p.acknowledged ? /* @__PURE__ */ jsxDEV(Check, { size: 15 }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 6309
          }, this) : /* @__PURE__ */ jsxDEV(Heart, { size: 15 }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 6328
          }, this),
          " ",
          p.acknowledged ? "Acknowledged" : "Acknowledge"
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 6202
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 5909
      }, this)
    ] }, p.id, true, {
      fileName: "<stdin>",
      lineNumber: 3,
      columnNumber: 4484
    }, this)) }, void 0, false, {
      fileName: "<stdin>",
      lineNumber: 3,
      columnNumber: 4440
    }, this),
    list.length === 0 && /* @__PURE__ */ jsxDEV("div", { className: "empty-card neu-raised", children: "No feelings in this view just yet." }, void 0, false, {
      fileName: "<stdin>",
      lineNumber: 3,
      columnNumber: 6445
    }, this)
  ] }, void 0, true, {
    fileName: "<stdin>",
    lineNumber: 3,
    columnNumber: 1422
  }, this);
}
export {
  SocialTimeline as default
};
