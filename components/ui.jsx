import { jsxDEV } from "react/jsx-dev-runtime";
import React, { useEffect } from "react";
import { X, Check } from "lucide-react";
function Button({ children, kind = "soft", icon: Icon, onClick, ...props }) {
  return /* @__PURE__ */ jsxDEV("button", { className: "btn btn-" + kind, onClick, ...props, children: [
    Icon && /* @__PURE__ */ jsxDEV(Icon, { size: 16 }, void 0, false, {
      fileName: "<stdin>",
      lineNumber: 2,
      columnNumber: 154
    }, this),
    children
  ] }, void 0, true, {
    fileName: "<stdin>",
    lineNumber: 2,
    columnNumber: 82
  }, this);
}
function Input({ label, id, error, ...props }) {
  return /* @__PURE__ */ jsxDEV("div", { className: "field", children: [
    /* @__PURE__ */ jsxDEV("label", { htmlFor: id, children: label }, void 0, false, {
      fileName: "<stdin>",
      lineNumber: 3,
      columnNumber: 80
    }, this),
    /* @__PURE__ */ jsxDEV("input", { id, className: "input", "aria-invalid": !!error, "aria-describedby": error ? id + "-error" : void 0, ...props }, void 0, false, {
      fileName: "<stdin>",
      lineNumber: 3,
      columnNumber: 115
    }, this),
    error && /* @__PURE__ */ jsxDEV("small", { id: id + "-error", role: "alert", children: error }, void 0, false, {
      fileName: "<stdin>",
      lineNumber: 3,
      columnNumber: 238
    }, this)
  ] }, void 0, true, {
    fileName: "<stdin>",
    lineNumber: 3,
    columnNumber: 57
  }, this);
}
function Card({ children, className = "", ...props }) {
  return /* @__PURE__ */ jsxDEV("section", { className: "card neu-raised " + className, ...props, children }, void 0, false, {
    fileName: "<stdin>",
    lineNumber: 4,
    columnNumber: 63
  }, this);
}
function Modal({ title, children, onClose }) {
  return /* @__PURE__ */ jsxDEV("div", { className: "modal-backdrop", children: /* @__PURE__ */ jsxDEV("section", { className: "modal glass", role: "dialog", "aria-modal": "true", "aria-label": title, children: [
    /* @__PURE__ */ jsxDEV("div", { className: "between", children: [
      /* @__PURE__ */ jsxDEV("h2", { className: "serif", children: title }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 5,
        columnNumber: 197
      }, this),
      /* @__PURE__ */ jsxDEV("button", { className: "icon-btn", "aria-label": "Close dialog", onClick: onClose, children: /* @__PURE__ */ jsxDEV(X, {}, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 5,
        columnNumber: 304
      }, this) }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 5,
        columnNumber: 231
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 5,
      columnNumber: 172
    }, this),
    children
  ] }, void 0, true, {
    fileName: "<stdin>",
    lineNumber: 5,
    columnNumber: 88
  }, this) }, void 0, false, {
    fileName: "<stdin>",
    lineNumber: 5,
    columnNumber: 56
  }, this);
}
function Avatar({ name = "Friend", src, size = "normal" }) {
  return /* @__PURE__ */ jsxDEV("span", { className: "avatar " + (size === "large" ? "large" : ""), "aria-label": name, children: src ? /* @__PURE__ */ jsxDEV("img", { src, alt: "" }, void 0, false, {
    fileName: "<stdin>",
    lineNumber: 6,
    columnNumber: 145
  }, this) : name.split(" ").map((x) => x[0]).slice(0, 2).join("") }, void 0, false, {
    fileName: "<stdin>",
    lineNumber: 6,
    columnNumber: 66
  }, this);
}
function Badge({ children }) {
  return /* @__PURE__ */ jsxDEV("span", { className: "pill neu-inset", children }, void 0, false, {
    fileName: "<stdin>",
    lineNumber: 7,
    columnNumber: 42
  }, this);
}
function Stepper({ step, total = 3 }) {
  return /* @__PURE__ */ jsxDEV("div", { className: "stepper", "aria-label": "Step " + step + " of " + total, children: Array.from({ length: total }, (_, i) => /* @__PURE__ */ jsxDEV("i", { className: i < step ? "active" : "" }, i, false, {
    fileName: "<stdin>",
    lineNumber: 8,
    columnNumber: 146
  }, this)) }, void 0, false, {
    fileName: "<stdin>",
    lineNumber: 8,
    columnNumber: 48
  }, this);
}
function Toast({ children, onClose }) {
  useEffect(() => {
    const timer = setTimeout(onClose, 2500);
    return () => clearTimeout(timer);
  }, []);
  return /* @__PURE__ */ jsxDEV("div", { className: "toast", role: "status", children: [
    /* @__PURE__ */ jsxDEV(Check, { size: 16 }, void 0, false, {
      fileName: "<stdin>",
      lineNumber: 9,
      columnNumber: 174
    }, this),
    children
  ] }, void 0, true, {
    fileName: "<stdin>",
    lineNumber: 9,
    columnNumber: 137
  }, this);
}
export {
  Avatar,
  Badge,
  Button,
  Card,
  Input,
  Modal,
  Stepper,
  Toast
};
