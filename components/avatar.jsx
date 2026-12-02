import React, { useEffect, useState } from "react";
import { assetUrl } from "../lib/api.ts";

const h = React.createElement;

function avatarInitials(name) {
  const words = String(name || "").trim().split(/\s+/).filter(Boolean);
  return words.slice(0, 2).map((word) => Array.from(word)[0]).join("").toUpperCase() || "…";
}

function Avatar({ name = "", label = "", initials = "", src, image, className = "", large = false, imageStyle }) {
  const displayName = String(name || label || initials || "").trim();
  const imageSource = assetUrl(src ?? image);
  const [imageFailed, setImageFailed] = useState(false);
  useEffect(() => setImageFailed(false), [imageSource]);
  const classes = [className || "avatar", large ? "large" : ""].filter(Boolean).join(" ");
  const imageNode = imageSource && !imageFailed ? h("img", {
    src: imageSource,
    alt: displayName || "Profile",
    style: { width: "100%", height: "100%", objectFit: "cover", borderRadius: "inherit", display: "block", ...imageStyle },
    onError: () => setImageFailed(true)
  }) : null;
  return h("span", { className: classes, "aria-label": displayName || "Profile" }, imageNode || avatarInitials(displayName));
}

export { Avatar, avatarInitials };
export default Avatar;
