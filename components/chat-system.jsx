import { Fragment, jsxDEV } from "react/jsx-dev-runtime";
import React, { useEffect, useRef, useState } from "react";
import { connectFeelSocket } from "../lib/socket.ts";
import { ArrowLeft, Check, CheckCheck, ChevronRight, Edit3, Forward, Heart, Image, MessageCircle, MoreHorizontal, Paperclip, Pin, Plus, Search, Send, Smile, Trash2, Users, Wind, X } from "lucide-react";
const moods = [["Love", "love", "\u2665", "#A2646A"], ["Gratitude", "gratitude", "\u2726", "#D6B294"], ["Apology", "apology", "\u25CC", "#F3C4C6"], ["Appreciation", "appreciation", "\u273F", "#C9868D"], ["Mindfulness", "mindfulness", "\u2727", "#B89A7A"], ["Thank You", "thanks", "\u2661", "#E6A4A8"]];
const seedConvos = [{ id: "amelia", name: "Amelia Rose", last: "How\u2019s your week feeling?", online: true, lastSeen: "Active now", pinned: true }, { id: "jonah", name: "Jonah Chen", last: "Thank you for listening.", online: true, lastSeen: "Active now" }, { id: "crew", name: "The Sunday Crew", last: "A little message, a little care.", group: true, online: false, lastSeen: "Yesterday" }];
const seedMessages = { amelia: [{ id: "a1", who: "theirs", text: "I\u2019ve been thinking about what you said. Thank you for trusting me with it.", time: Date.now() - 36e5 }, { id: "a2", who: "mine", text: "Thank you for listening, Amelia. It means a lot.", time: Date.now() - 18e5, seen: true }, { id: "a3", who: "theirs", text: "Always. How\u2019s your week feeling?", time: Date.now() - 3e5 }], jonah: [{ id: "j1", who: "theirs", text: "You made a hard day easier. Thanks for being there.", time: Date.now() - 2e5 }], crew: [{ id: "c1", who: "theirs", text: "Sunday brunch at noon? I\u2019ll bring the good bread.", time: Date.now() - 864e5 }] };
function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key) || "null") || fallback;
  } catch {
    return fallback;
  }
}
function Avatar({ name }) {
  return /* @__PURE__ */ jsxDEV("span", { className: "avatar", "aria-label": name, children: name.split(" ").map((x) => x[0]).slice(0, 2).join("") }, void 0, false, {
    fileName: "<stdin>",
    lineNumber: 2,
    columnNumber: 1325
  }, this);
}
function Glyph({ mood }) {
  let m = moods.find((x) => x[0] === mood) || moods[0];
  return /* @__PURE__ */ jsxDEV("span", { className: "glyph " + m[1], style: { background: m[3] + "28", color: m[3] }, children: m[2] }, void 0, false, {
    fileName: "<stdin>",
    lineNumber: 2,
    columnNumber: 1499
  }, this);
}
async function imageURL(file) {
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
function ChatSystem() {
  const [convos, setConvos] = useState(() => read("feel-chat-conversations", seedConvos)), [allMessages, setAllMessages] = useState(() => read("feel-chat-messages", seedMessages)), [selected, setSelected] = useState("amelia"), [thread, setThread] = useState(false), [text, setText] = useState(""), [search, setSearch] = useState(""), [messageSearch, setMessageSearch] = useState(""), [menu, setMenu] = useState(""), [reply, setReply] = useState(null), [editing, setEditing] = useState(null), [reaction, setReaction] = useState(""), [gallery, setGallery] = useState(false), [forward, setForward] = useState(null), [photo, setPhoto] = useState(""), [typing, setTyping] = useState(false), [showArchived, setShowArchived] = useState(false);
  const endRef = useRef(null), fileRef = useRef(null), socketRef = useRef(null);
  const current = convos.find((c) => c.id === selected) || convos[0], messages = allMessages[selected] || [], visible = messages.filter((m) => !messageSearch || m.text?.toLowerCase().includes(messageSearch.toLowerCase()));
  useEffect(() => {
    localStorage.setItem("feel-chat-conversations", JSON.stringify(convos));
  }, [convos]);
  useEffect(() => {
    localStorage.setItem("feel-chat-messages", JSON.stringify(allMessages));
  }, [allMessages]);
  useEffect(() => {
    const socket = connectFeelSocket();
    socketRef.current = socket;
    if (!socket) return;
    socket.on("message:new", (incoming) => {
      let msg = { id: incoming.id || "remote-" + Date.now(), who: "theirs", text: incoming.body || "", time: incoming.createdAt ? new Date(incoming.createdAt).getTime() : Date.now(), seen: false };
      setAllMessages((old) => ({ ...old, [incoming.chatId]: [...old[incoming.chatId] || [], msg] }));
      setConvos((cs) => cs.map((c) => c.id === incoming.chatId ? { ...c, last: msg.text } : c));
    });
    socket.on("typing", (event) => {
      if (event.chatId === selected) setTyping(!!event.typing);
    });
    socket.on("presence", (event) => setConvos((cs) => cs.map((c) => c.id === event.userId ? { ...c, online: !!event.online, lastSeen: event.online ? "Active now" : "Recently" } : c)));
    socket.on("message:read", (event) => setAllMessages((old) => ({ ...old, [event.chatId]: (old[event.chatId] || []).map((m) => event.messageIds?.includes(m.id) ? { ...m, seen: true } : m) })));
    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [selected]);
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, thread]);
  const update = (fn) => setAllMessages((old) => ({ ...old, [selected]: fn(old[selected] || []) }));
  const send = () => {
    if (!text.trim() && !photo) return;
    let item = { id: "msg-" + Date.now(), who: "mine", text: text.trim(), image: photo, time: Date.now(), seen: true, replyTo: reply?.id || null };
    update((old) => [...old, item]);
    socketRef.current?.emit("message:send", { chatId: selected, clientId: item.id, body: item.text });
    socketRef.current?.emit("typing", { chatId: selected, typing: false });
    setText("");
    setPhoto("");
    setReply(null);
    setTyping(true);
    setTimeout(() => setTyping(false), 1300);
    setConvos((cs) => cs.map((c) => c.id === selected ? { ...c, last: item.text || "Photo" } : c));
  };
  const add = () => {
    let id = "new-" + Date.now(), name = "New connection";
    setConvos((cs) => [{ id, name, last: "Start a little conversation", online: false, lastSeen: "Just joined" }, ...cs]);
    setAllMessages((ms) => ({ ...ms, [id]: [] }));
    setSelected(id);
    setThread(true);
  };
  const chooseReaction = (id, name) => update((xs) => xs.map((m) => m.id === id ? { ...m, reaction: m.reaction === name ? "" : name } : m));
  const removeMessage = (id) => update((xs) => xs.map((m) => m.id === id ? { ...m, deleted: true, text: "This message was deleted." } : m));
  const saveEdit = (id, value) => {
    update((xs) => xs.map((m) => m.id === id ? { ...m, text: value, edited: true } : m));
    setEditing(null);
  };
  const sendForward = (target) => {
    let item = messages.find((m) => m.id === forward);
    if (item) {
      setAllMessages((xs) => ({ ...xs, [target]: [...xs[target] || [], { ...item, id: "forward-" + Date.now(), who: "mine", time: Date.now(), forwarded: true }] }));
      setConvos((cs) => cs.map((c) => c.id === target ? { ...c, last: item.text || "Photo" } : c));
    }
    setForward(null);
  };
  const relative = (t) => {
    let n = Math.max(1, Math.floor((Date.now() - t) / 6e4));
    return n < 60 ? n + " min ago" : n < 1440 ? Math.floor(n / 60) + " hr ago" : Math.floor(n / 1440) + " days ago";
  };
  const media = messages.filter((m) => m.image), activeConvos = convos.filter((c) => showArchived ? c.archived : !c.archived);
  return /* @__PURE__ */ jsxDEV("div", { className: "chat-layout enhanced-chat " + (thread ? "thread-open" : ""), children: [
    /* @__PURE__ */ jsxDEV("aside", { className: "chat-list", children: [
      /* @__PURE__ */ jsxDEV("div", { className: "between", children: [
        /* @__PURE__ */ jsxDEV("h2", { className: "serif", style: { fontSize: 25, margin: 0 }, children: "Messages" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 4061
        }, this),
        /* @__PURE__ */ jsxDEV("button", { className: "icon-btn", "aria-label": "New conversation", onClick: add, children: /* @__PURE__ */ jsxDEV(Plus, { size: 18 }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 4200
        }, this) }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 4127
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 4036
      }, this),
      /* @__PURE__ */ jsxDEV("label", { className: "chat-search", children: [
        /* @__PURE__ */ jsxDEV(Search, { size: 15 }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 4263
        }, this),
        /* @__PURE__ */ jsxDEV("input", { "aria-label": "Search conversations", value: search, onChange: (e) => setSearch(e.target.value), placeholder: "Find a conversation" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 4282
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 4232
      }, this),
      /* @__PURE__ */ jsxDEV("div", { className: "convo-list", children: activeConvos.filter((c) => c.name.toLowerCase().includes(search.toLowerCase())).map((c) => /* @__PURE__ */ jsxDEV("button", { className: "convo " + (selected === c.id ? "active" : ""), onClick: () => {
        setSelected(c.id);
        setThread(true);
      }, children: [
        /* @__PURE__ */ jsxDEV("span", { className: "convo-avatar-wrap", children: [
          /* @__PURE__ */ jsxDEV(Avatar, { name: c.name }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 4689
          }, this),
          c.online && /* @__PURE__ */ jsxDEV("i", { className: "online" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 4723
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 4653
        }, this),
        /* @__PURE__ */ jsxDEV("span", { className: "convo-copy", children: [
          /* @__PURE__ */ jsxDEV("b", { children: [
            c.name,
            c.pinned && /* @__PURE__ */ jsxDEV(Pin, { size: 12 }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 3,
              columnNumber: 4805
            }, this)
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 4783
          }, this),
          /* @__PURE__ */ jsxDEV("small", { children: c.last }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 4826
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 4754
        }, this),
        c.unread && /* @__PURE__ */ jsxDEV("i", { className: "chat-unread-dot" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 4867
        }, this)
      ] }, c.id, true, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 4533
      }, this)) }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 4421
      }, this),
      /* @__PURE__ */ jsxDEV("button", { className: "archive-link", onClick: () => setShowArchived(!showArchived), children: showArchived ? "Back to conversations" : "Archived conversations" }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 4917
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 3,
      columnNumber: 4007
    }, this),
    /* @__PURE__ */ jsxDEV("section", { className: "chat-thread", children: [
      /* @__PURE__ */ jsxDEV("header", { className: "chat-head", children: [
        /* @__PURE__ */ jsxDEV("div", { className: "row", children: [
          /* @__PURE__ */ jsxDEV("button", { className: "icon-btn back-chat", "aria-label": "Back to conversations", onClick: () => setThread(false), children: /* @__PURE__ */ jsxDEV(ArrowLeft, { size: 17 }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 5264
          }, this) }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 5159
          }, this),
          /* @__PURE__ */ jsxDEV(Avatar, { name: current?.name || "Friend" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 5295
          }, this),
          /* @__PURE__ */ jsxDEV("div", { children: [
            /* @__PURE__ */ jsxDEV("b", { children: current?.name }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 3,
              columnNumber: 5340
            }, this),
            /* @__PURE__ */ jsxDEV("div", { className: "chat-presence", children: [
              /* @__PURE__ */ jsxDEV("i", { className: current?.online ? "online" : "offline" }, void 0, false, {
                fileName: "<stdin>",
                lineNumber: 3,
                columnNumber: 5393
              }, this),
              current?.online ? "Online" : current?.lastSeen ? "Last seen " + current.lastSeen : "Offline"
            ] }, void 0, true, {
              fileName: "<stdin>",
              lineNumber: 3,
              columnNumber: 5362
            }, this)
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 5335
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 5138
        }, this),
        /* @__PURE__ */ jsxDEV("div", { className: "chat-head-actions", children: [
          /* @__PURE__ */ jsxDEV("button", { className: "icon-btn", "aria-label": "Search messages", onClick: () => setMenu(menu === "search" ? "" : "search"), children: /* @__PURE__ */ jsxDEV(Search, { size: 16 }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 5690
          }, this) }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 5581
          }, this),
          /* @__PURE__ */ jsxDEV("button", { className: "icon-btn", "aria-label": "Shared media gallery", onClick: () => setGallery(true), children: /* @__PURE__ */ jsxDEV(Image, { size: 16 }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 5812
          }, this) }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 5718
          }, this),
          /* @__PURE__ */ jsxDEV("button", { className: "icon-btn", "aria-label": "Conversation options", onClick: () => setMenu(menu === "conversation" ? "" : "conversation"), children: /* @__PURE__ */ jsxDEV(MoreHorizontal, { size: 18 }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 5965
          }, this) }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 5839
          }, this),
          menu === "search" && /* @__PURE__ */ jsxDEV("input", { className: "chat-inline-search", autoFocus: true, placeholder: "Search this chat", value: messageSearch, onChange: (e) => setMessageSearch(e.target.value) }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 6019
          }, this),
          menu === "conversation" && /* @__PURE__ */ jsxDEV("div", { className: "chat-options", children: [
            /* @__PURE__ */ jsxDEV("button", { onClick: () => {
              setConvos((cs) => cs.map((c) => c.id === selected ? { ...c, pinned: !c.pinned } : c));
              setMenu("");
            }, children: [
              /* @__PURE__ */ jsxDEV(Pin, { size: 14 }, void 0, false, {
                fileName: "<stdin>",
                lineNumber: 3,
                columnNumber: 6327
              }, this),
              " ",
              current?.pinned ? "Unpin" : "Pin",
              " conversation"
            ] }, void 0, true, {
              fileName: "<stdin>",
              lineNumber: 3,
              columnNumber: 6223
            }, this),
            /* @__PURE__ */ jsxDEV("button", { onClick: () => {
              setConvos((cs) => cs.map((c) => c.id === selected ? { ...c, archived: !c.archived } : c));
              setMenu("");
            }, children: "Archive conversation" }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 3,
              columnNumber: 6397
            }, this),
            /* @__PURE__ */ jsxDEV("button", { onClick: () => {
              setConvos((cs) => cs.map((c) => c.id === selected ? { ...c, muted: !c.muted } : c));
              setMenu("");
            }, children: [
              current?.muted ? "Unmute" : "Mute",
              " conversation"
            ] }, void 0, true, {
              fileName: "<stdin>",
              lineNumber: 3,
              columnNumber: 6534
            }, this),
            /* @__PURE__ */ jsxDEV("button", { className: "danger-action", onClick: () => {
              setConvos((cs) => cs.filter((c) => c.id !== selected));
              setThread(false);
              setMenu("");
            }, children: "Unfriend / remove" }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 3,
              columnNumber: 6690
            }, this)
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 6193
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 5546
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 5108
      }, this),
      /* @__PURE__ */ jsxDEV("div", { className: "chat-messages", children: [
        visible.map((m) => /* @__PURE__ */ jsxDEV("article", { className: "message-line " + (m.who === "mine" ? "mine" : "theirs"), children: /* @__PURE__ */ jsxDEV("div", { className: "bubble " + (m.who === "mine" ? "mine" : "theirs"), children: [
          m.forwarded && /* @__PURE__ */ jsxDEV("small", { className: "forward-label", children: [
            /* @__PURE__ */ jsxDEV(Forward, { size: 11 }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 3,
              columnNumber: 7097
            }, this),
            " Forwarded"
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 7064
          }, this),
          m.replyTo && /* @__PURE__ */ jsxDEV("small", { className: "reply-quote", children: "Replying to a previous message" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 7148
          }, this),
          m.deleted ? /* @__PURE__ */ jsxDEV("i", { children: m.text }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 7229
          }, this) : editing === m.id ? /* @__PURE__ */ jsxDEV("div", { className: "edit-inline", children: [
            /* @__PURE__ */ jsxDEV("input", { id: "edit-" + m.id, defaultValue: m.text }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 3,
              columnNumber: 7289
            }, this),
            /* @__PURE__ */ jsxDEV("button", { onClick: () => saveEdit(m.id, document.getElementById("edit-" + m.id).value), children: /* @__PURE__ */ jsxDEV(Check, { size: 14 }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 3,
              columnNumber: 7418
            }, this) }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 3,
              columnNumber: 7337
            }, this)
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 7260
          }, this) : /* @__PURE__ */ jsxDEV(Fragment, { children: [
            m.text && /* @__PURE__ */ jsxDEV("span", { children: m.text }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 3,
              columnNumber: 7463
            }, this),
            m.image && /* @__PURE__ */ jsxDEV("img", { className: "chat-image", src: m.image, alt: "Shared in chat" }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 3,
              columnNumber: 7495
            }, this)
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 7452
          }, this),
          m.reaction && /* @__PURE__ */ jsxDEV("span", { className: "message-reaction", children: [
            /* @__PURE__ */ jsxDEV(Glyph, { mood: m.reaction }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 3,
              columnNumber: 7612
            }, this),
            m.reaction
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 7577
          }, this),
          /* @__PURE__ */ jsxDEV("div", { className: "message-meta", children: [
            m.edited && "Edited \xB7 ",
            relative(m.time),
            " ",
            m.who === "mine" && /* @__PURE__ */ jsxDEV("span", { children: m.seen ? /* @__PURE__ */ jsxDEV(Fragment, { children: [
              /* @__PURE__ */ jsxDEV(CheckCheck, { size: 12 }, void 0, false, {
                fileName: "<stdin>",
                lineNumber: 3,
                columnNumber: 7763
              }, this),
              " Seen"
            ] }, void 0, true, {
              fileName: "<stdin>",
              lineNumber: 3,
              columnNumber: 7761
            }, this) : /* @__PURE__ */ jsxDEV(Fragment, { children: [
              /* @__PURE__ */ jsxDEV(Check, { size: 12 }, void 0, false, {
                fileName: "<stdin>",
                lineNumber: 3,
                columnNumber: 7797
              }, this),
              " Sent"
            ] }, void 0, true, {
              fileName: "<stdin>",
              lineNumber: 3,
              columnNumber: 7795
            }, this) }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 3,
              columnNumber: 7747
            }, this)
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 7658
          }, this),
          /* @__PURE__ */ jsxDEV("div", { className: "message-actions", children: [
            /* @__PURE__ */ jsxDEV("button", { "aria-label": "Reply to message", onClick: () => setReply(m), children: /* @__PURE__ */ jsxDEV(MessageCircle, { size: 13 }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 3,
              columnNumber: 7935
            }, this) }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 3,
              columnNumber: 7871
            }, this),
            /* @__PURE__ */ jsxDEV("button", { "aria-label": "React with a Hi Six emotion", onClick: () => setReaction(reaction === m.id ? "" : m.id), children: /* @__PURE__ */ jsxDEV(Smile, { size: 13 }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 3,
              columnNumber: 8070
            }, this) }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 3,
              columnNumber: 7970
            }, this),
            /* @__PURE__ */ jsxDEV("button", { "aria-label": "More message actions", onClick: () => setMenu(menu === m.id ? "" : m.id), children: /* @__PURE__ */ jsxDEV(MoreHorizontal, { size: 14 }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 3,
              columnNumber: 8182
            }, this) }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 3,
              columnNumber: 8097
            }, this)
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 7838
          }, this),
          reaction === m.id && /* @__PURE__ */ jsxDEV("div", { className: "message-react-picker", children: moods.map((x) => /* @__PURE__ */ jsxDEV("button", { "aria-label": x[0], title: x[0], onClick: () => {
            chooseReaction(m.id, x[0]);
            setReaction("");
          }, children: /* @__PURE__ */ jsxDEV(Glyph, { mood: x[0] }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 8402
          }, this) }, x[0], false, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 8294
          }, this)) }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 8242
          }, this),
          menu === m.id && /* @__PURE__ */ jsxDEV("div", { className: "message-menu", children: [
            m.who === "mine" && Date.now() - m.time < 15 * 60 * 1e3 && !m.deleted && /* @__PURE__ */ jsxDEV("button", { onClick: () => {
              setEditing(m.id);
              setMenu("");
            }, children: [
              /* @__PURE__ */ jsxDEV(Edit3, { size: 13 }, void 0, false, {
                fileName: "<stdin>",
                lineNumber: 3,
                columnNumber: 8596
              }, this),
              " Edit"
            ] }, void 0, true, {
              fileName: "<stdin>",
              lineNumber: 3,
              columnNumber: 8543
            }, this),
            /* @__PURE__ */ jsxDEV("button", { onClick: () => {
              setReply(m);
              setMenu("");
            }, children: "Reply" }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 3,
              columnNumber: 8629
            }, this),
            /* @__PURE__ */ jsxDEV("button", { onClick: () => {
              setForward(m.id);
              setMenu("");
            }, children: [
              /* @__PURE__ */ jsxDEV(Forward, { size: 13 }, void 0, false, {
                fileName: "<stdin>",
                lineNumber: 3,
                columnNumber: 8744
              }, this),
              " Forward"
            ] }, void 0, true, {
              fileName: "<stdin>",
              lineNumber: 3,
              columnNumber: 8691
            }, this),
            m.who === "mine" && /* @__PURE__ */ jsxDEV("button", { onClick: () => {
              removeMessage(m.id);
              setMenu("");
            }, children: [
              /* @__PURE__ */ jsxDEV(Trash2, { size: 13 }, void 0, false, {
                fileName: "<stdin>",
                lineNumber: 3,
                columnNumber: 8854
              }, this),
              " Delete"
            ] }, void 0, true, {
              fileName: "<stdin>",
              lineNumber: 3,
              columnNumber: 8798
            }, this)
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 8454
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 6990
        }, this) }, m.id, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 6909
        }, this)),
        /* @__PURE__ */ jsxDEV("div", { ref: endRef }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 8915
        }, this),
        typing && /* @__PURE__ */ jsxDEV("div", { className: "typing", "aria-label": "Typing", children: [
          /* @__PURE__ */ jsxDEV("i", {}, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 8987
          }, this),
          /* @__PURE__ */ jsxDEV("i", {}, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 8991
          }, this),
          /* @__PURE__ */ jsxDEV("i", {}, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 3,
            columnNumber: 8995
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 8943
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 6862
      }, this),
      reply && /* @__PURE__ */ jsxDEV("div", { className: "reply-composer", children: [
        /* @__PURE__ */ jsxDEV("span", { children: [
          "Replying to: ",
          reply.text || "Photo"
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 9052
        }, this),
        /* @__PURE__ */ jsxDEV("button", { "aria-label": "Cancel reply", onClick: () => setReply(null), children: /* @__PURE__ */ jsxDEV(X, { size: 14 }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 9162
        }, this) }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 9099
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 9020
      }, this),
      /* @__PURE__ */ jsxDEV("div", { className: "chat-composer glass", children: [
        /* @__PURE__ */ jsxDEV("button", { className: "icon-btn", "aria-label": "Attach a photo", onClick: () => fileRef.current?.click(), children: /* @__PURE__ */ jsxDEV(Paperclip, { size: 17 }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 9325
        }, this) }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 9229
        }, this),
        /* @__PURE__ */ jsxDEV("input", { ref: fileRef, type: "file", accept: "image/*", hidden: true, onChange: async (e) => {
          let f = e.target.files?.[0];
          if (f) {
            setPhoto(await imageURL(f));
            e.target.value = "";
          }
        } }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 9356
        }, this),
        /* @__PURE__ */ jsxDEV("button", { className: "icon-btn", "aria-label": "Add a Hi Six feeling", onClick: () => setText((t) => t + " [Love]"), children: /* @__PURE__ */ jsxDEV(Heart, { size: 17 }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 9616
        }, this) }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 9515
        }, this),
        /* @__PURE__ */ jsxDEV("input", { value: text, onChange: (e) => {
          setText(e.target.value);
          socketRef.current?.emit("typing", { chatId: selected, typing: !!e.target.value });
        }, onKeyDown: (e) => e.key === "Enter" && send(), placeholder: "Write a message\u2026", "aria-label": "Message" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 9643
        }, this),
        /* @__PURE__ */ jsxDEV("button", { className: "icon-btn", "aria-label": "Emoji picker", onClick: () => setText((t) => t + " \u2600"), children: /* @__PURE__ */ jsxDEV(Smile, { size: 18 }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 9959
        }, this) }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 9871
        }, this),
        /* @__PURE__ */ jsxDEV("button", { className: "icon-btn", "aria-label": "Send message", onClick: send, style: { background: "var(--orange)", color: "#fff" }, children: /* @__PURE__ */ jsxDEV(Send, { size: 17 }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 10106
        }, this) }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 9986
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 9192
      }, this),
      photo && /* @__PURE__ */ jsxDEV("div", { className: "attachment-preview chat-attachment", children: [
        /* @__PURE__ */ jsxDEV("img", { src: photo, alt: "Ready to send" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 10198
        }, this),
        /* @__PURE__ */ jsxDEV("button", { className: "icon-btn", "aria-label": "Remove photo", onClick: () => setPhoto(""), children: /* @__PURE__ */ jsxDEV(X, { size: 14 }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 10318
        }, this) }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 10236
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 10146
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 3,
      columnNumber: 5075
    }, this),
    /* @__PURE__ */ jsxDEV("aside", { className: "chat-detail", children: [
      /* @__PURE__ */ jsxDEV("div", { className: "eyebrow", children: "Your connection" }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 10389
      }, this),
      /* @__PURE__ */ jsxDEV("div", { className: "chat-profile", children: [
        /* @__PURE__ */ jsxDEV(Avatar, { name: current?.name || "Friend" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 10465
        }, this),
        /* @__PURE__ */ jsxDEV("h3", { className: "serif", children: current?.name }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 10505
        }, this),
        /* @__PURE__ */ jsxDEV("span", { className: "small muted", children: current?.group ? "A group of friends" : "Connected for 8 years" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 10547
        }, this),
        /* @__PURE__ */ jsxDEV("span", { className: "last-seen", children: current?.online ? "Online now" : "Last seen " + (current?.lastSeen || "recently") }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 10645
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 10435
      }, this),
      /* @__PURE__ */ jsxDEV("button", { className: "shared-media-card", onClick: () => setGallery(true), children: [
        /* @__PURE__ */ jsxDEV(Image, { size: 17 }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 10830
        }, this),
        " Shared media ",
        /* @__PURE__ */ jsxDEV("b", { children: media.length }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 10862
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 10761
      }, this),
      /* @__PURE__ */ jsxDEV("button", { className: "btn btn-soft", onClick: () => setConvos((cs) => cs.map((c) => c.id === selected ? { ...c, pinned: !c.pinned } : c)), children: [
        /* @__PURE__ */ jsxDEV(Pin, { size: 15 }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 11007
        }, this),
        current?.pinned ? "Pinned" : "Pin conversation"
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 10892
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 3,
      columnNumber: 10358
    }, this),
    gallery && /* @__PURE__ */ jsxDEV("div", { className: "gallery-overlay", role: "dialog", "aria-modal": "true", children: /* @__PURE__ */ jsxDEV("section", { className: "gallery-card glass", children: [
      /* @__PURE__ */ jsxDEV("div", { className: "between", children: [
        /* @__PURE__ */ jsxDEV("h2", { className: "serif", children: "Shared media" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 11225
        }, this),
        /* @__PURE__ */ jsxDEV("button", { className: "icon-btn", onClick: () => setGallery(false), "aria-label": "Close gallery", children: /* @__PURE__ */ jsxDEV(X, {}, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 11352
        }, this) }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 11264
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 11200
      }, this),
      media.length ? /* @__PURE__ */ jsxDEV("div", { className: "media-grid", children: media.map((m) => /* @__PURE__ */ jsxDEV("img", { src: m.image, alt: "Shared conversation media" }, m.id, false, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 11427
      }, this)) }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 11385
      }, this) : /* @__PURE__ */ jsxDEV("p", { className: "muted", children: "Photos shared in this conversation will appear here." }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 11499
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 3,
      columnNumber: 11160
    }, this) }, void 0, false, {
      fileName: "<stdin>",
      lineNumber: 3,
      columnNumber: 11095
    }, this),
    forward && /* @__PURE__ */ jsxDEV("div", { className: "gallery-overlay", children: /* @__PURE__ */ jsxDEV("section", { className: "gallery-card glass", children: [
      /* @__PURE__ */ jsxDEV("div", { className: "between", children: [
        /* @__PURE__ */ jsxDEV("h2", { className: "serif", children: "Forward message" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 11702
        }, this),
        /* @__PURE__ */ jsxDEV("button", { className: "icon-btn", onClick: () => setForward(null), children: /* @__PURE__ */ jsxDEV(X, {}, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 11804
        }, this) }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 11744
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 11677
      }, this),
      convos.filter((c) => c.id !== selected).map((c) => /* @__PURE__ */ jsxDEV("button", { className: "forward-target", onClick: () => sendForward(c.id), children: [
        /* @__PURE__ */ jsxDEV(Avatar, { name: c.name }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 11943
        }, this),
        c.name,
        /* @__PURE__ */ jsxDEV(ChevronRight, { size: 15 }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 3,
          columnNumber: 11974
        }, this)
      ] }, c.id, true, {
        fileName: "<stdin>",
        lineNumber: 3,
        columnNumber: 11865
      }, this))
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 3,
      columnNumber: 11637
    }, this) }, void 0, false, {
      fileName: "<stdin>",
      lineNumber: 3,
      columnNumber: 11604
    }, this)
  ] }, void 0, true, {
    fileName: "<stdin>",
    lineNumber: 3,
    columnNumber: 3935
  }, this);
}
export {
  ChatSystem as default
};
