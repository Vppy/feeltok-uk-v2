import React, { useEffect, useState } from "react";
import { Check, Copy, Plus, QrCode } from "lucide-react";
import { apiErrorMessage, createInviteResult, getInviteQrResult, getInvitesResult } from "../lib/api.js";

const h = React.createElement;

function isActive(invite) {
  return invite.status === "pending" && new Date(invite.expiresAt).getTime() > Date.now();
}

function InvitePage({ toast }) {
  const [invites, setInvites] = useState([]);
  const [activeInviteId, setActiveInviteId] = useState("");
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");

  const activeInvite = invites.find((invite) => String(invite.id) === activeInviteId && isActive(invite));
  const inviteLink = activeInvite?.link || "";

  const loadInvites = async () => {
    setLoading(true);
    setError("");
    const result = await getInvitesResult();
    if (result.error) {
      setError(apiErrorMessage(result));
      setLoading(false);
      return;
    }
    const nextInvites = Array.isArray(result.data) ? result.data : [];
    setInvites(nextInvites);
    setActiveInviteId((current) => nextInvites.some((invite) => String(invite.id) === current && isActive(invite))
      ? current
      : String(nextInvites.find(isActive)?.id || ""));
    setLoading(false);
  };

  useEffect(() => { loadInvites(); }, []);

  useEffect(() => {
    if (!activeInviteId || !activeInvite) {
      setQrDataUrl("");
      return undefined;
    }
    let cancelled = false;
    setQrDataUrl("");
    getInviteQrResult(activeInviteId).then((result) => {
      if (cancelled) return;
      if (result.error) {
        setError(apiErrorMessage(result));
        return;
      }
      setQrDataUrl(result.data?.qrDataUrl || "");
    });
    return () => { cancelled = true; };
  }, [activeInviteId, activeInvite?.link]);

  const create = async () => {
    setCreating(true);
    setError("");
    const result = await createInviteResult();
    setCreating(false);
    if (result.error) {
      setError(apiErrorMessage(result));
      return;
    }
    setInvites((previous) => [result.data, ...previous]);
    setActiveInviteId(String(result.data.id));
    toast?.("Your invitation link is ready.");
  };

  const copyLink = async () => {
    if (!inviteLink) return;
    try {
      await navigator.clipboard.writeText(inviteLink);
      toast?.("Invite link copied. Share it with care.");
    } catch {
      setError("Could not copy the link. You can select and copy it from the field.");
    }
  };

  const inviteRows = invites.map((invite) => {
    const active = isActive(invite);
    const status = active ? "Pending" : invite.status === "pending" ? "Expired" : invite.status === "used" ? "Used" : "Expired";
    return h("tr", { key: invite.id },
      h("td", null, new Date(invite.createdAt).toLocaleDateString()),
      h("td", null, h("span", { className: "pill", "aria-label": `Invite status: ${status}` }, status)),
      h("td", null, new Date(invite.expiresAt).toLocaleDateString()),
      h("td", null, active && h("button", { className: "btn btn-soft", type: "button", onClick: () => setActiveInviteId(String(invite.id)) }, "Share"))
    );
  });

  return h(React.Fragment, null,
    h("div", { className: "page-head" },
      h("div", null,
        h("div", { className: "eyebrow orange" }, "A little more connection"),
        h("h1", { className: "page-title serif" }, "Invite a friend."),
        h("span", { className: "muted" }, "Share a one-time link, or let a friend scan your QR code.")
      ),
      h("button", { className: "btn btn-primary", type: "button", disabled: creating, onClick: create }, h(Plus, { size: 16 }), creating ? "Creating…" : "Create invite link")
    ),
    error && h("div", { className: "card calendar-error", role: "alert" }, error, h("button", { className: "btn btn-soft", type: "button", onClick: loadInvites }, "Retry")),
    h("div", { className: "invite-grid" },
      h("section", { className: "card neu-raised" },
        h("div", { className: "eyebrow" }, "Your invitation"),
        h("h2", { className: "serif", style: { fontSize: 29, margin: "8px 0" } }, "Make the first hello."),
        h("p", { className: "muted" }, "Each link works once and expires after 14 days. The invitation token stays inside the link."),
        loading
          ? h("p", { className: "muted", role: "status" }, "Loading your invitations…")
          : inviteLink
            ? h(React.Fragment, null,
              h("label", { className: "field", htmlFor: "inviteLink" }, h("span", null, "Invite link"), h("input", { id: "inviteLink", className: "input", type: "url", value: inviteLink, readOnly: true, onFocus: (event) => event.target.select() })),
              h("button", { className: "btn btn-primary", type: "button", onClick: copyLink }, h(Copy, { size: 16 }), "Copy invite link")
            )
            : h("p", { className: "muted" }, "Create an invite link to share with someone new.")
      ),
      h("section", { className: "card neu-raised", style: { display: "grid", justifyItems: "center", textAlign: "center" } },
        h("div", { className: "eyebrow" }, "A little keepsake"),
        h("h2", { className: "serif", style: { fontSize: 24, margin: "8px 0 18px" } }, "Scan to join"),
        qrDataUrl
          ? h("img", { src: qrDataUrl, alt: "QR code for the selected one-time invitation link", width: 256, height: 256, style: { width: 192, height: 192, imageRendering: "pixelated", background: "#fff", borderRadius: 10 } })
          : h("div", { className: "qr", role: "img", "aria-label": "QR code will appear when an active invite is selected" }, h(QrCode, { size: 42 })),
        h("p", { className: "small muted" }, activeInvite ? "This QR code opens the same one-time invite link." : "Create or select an active invite to show its QR code.")
      )
    ),
    h("section", { className: "card neu-raised", style: { marginTop: 18 } },
      h("div", { className: "between" },
        h("div", null, h("div", { className: "eyebrow" }, "Your invitations"), h("h2", { className: "serif", style: { fontSize: 25, margin: "6px 0 14px" } }, "A few doors you’ve opened.")),
        h("span", { className: "small muted" }, `${invites.filter((invite) => invite.status === "used").length} used`)
      ),
      loading ? h("p", { className: "muted" }, "Loading…") : invites.length
        ? h("div", { style: { overflowX: "auto" } },
          h("table", { className: "table" },
            h("thead", null, h("tr", null, h("th", null, "CREATED"), h("th", null, "STATUS"), h("th", null, "EXPIRES"), h("th", null, "LINK"))),
            h("tbody", null, inviteRows)
          )
        )
        : h("p", { className: "muted" }, "No invitations yet. Create a link when you’re ready.")
    )
  );
}

export default InvitePage;
