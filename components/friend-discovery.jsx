import React, { useEffect, useRef, useState } from "react";
import { ArrowRight, Search, UserPlus } from "lucide-react";
import { apiErrorMessage, getFriendsResult, searchUsersResult, sendFriendRequest } from "../lib/api.js";
import { connectFeelSocket } from "../lib/socket.js";
import Avatar from "./avatar.jsx";

const h = React.createElement;

function FriendDiscovery({ toast, compact = false, onFriendsChange }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sending, setSending] = useState("");
  const queryRef = useRef("");

  useEffect(() => { queryRef.current = query; }, [query]);

  useEffect(() => {
    const socket = connectFeelSocket();
    if (!socket) return undefined;
    const refresh = () => {
      const value = queryRef.current.trim();
      if (value.length < 2) return;
      searchUsersResult(value).then((result) => { if (!result.error) setResults(result.data?.users || []); });
    };
    socket.on("friendship:updated", refresh);
    return () => { socket.off("friendship:updated", refresh); socket.disconnect(); };
  }, []);

  useEffect(() => {
    const value = query.trim();
    if (value.length < 2) { setResults([]); setError(""); setLoading(false); return; }
    let active = true;
    setLoading(true); setError("");
    const timer = setTimeout(async () => {
      const result = await searchUsersResult(value);
      if (!active) return;
      setLoading(false);
      if (result.error) { setError(apiErrorMessage(result)); return; }
      setResults(result.data?.users || []);
    }, 250);
    return () => { active = false; clearTimeout(timer); };
  }, [query]);

  const request = async (person) => {
    const id = person.id || person._id;
    setSending(id); setError("");
    const result = await sendFriendRequest(id);
    setSending("");
    if (result.error) { setError(apiErrorMessage(result)); return; }
    setResults((old) => old.map((item) => (item.id || item._id) === id ? { ...item, connectionStatus: "pending-sent" } : item));
    toast?.(`Friend request sent to ${person.name}.`);
  };

  const refreshConnections = async () => {
    setLoading(true); setError("");
    const result = await getFriendsResult();
    setLoading(false);
    if (result.error) { setError(apiErrorMessage(result)); return; }
    const friends = result.data?.friends || [];
    onFriendsChange?.(friends);
    if (!friends.length) toast?.("No accepted connections yet. The other person must accept your request first.");
  };

  return h("section", { className: `friend-discovery ${compact ? "compact" : ""}`, "aria-label": "Find friends" },
    h("div", { className: "friend-discovery-heading" }, h(UserPlus, { size: 17 }), h("div", null, h("b", null, "Find people to connect with"), h("small", { className: "muted" }, "Accepted friends appear in your feeling and message pickers. Search respects profile visibility and blocks.")), h("button", { type: "button", className: "friend-refresh", onClick: refreshConnections }, "Refresh connections")),
    h("label", { className: "friend-discovery-search" }, h(Search, { size: 16 }), h("input", { type: "search", value: query, onChange: (event) => setQuery(event.target.value), placeholder: "Search by name", "aria-label": "Search people by name", maxLength: 80 })),
    error && h("p", { className: "friend-discovery-error", role: "alert" }, error),
    loading && h("p", { className: "muted friend-discovery-hint", role: "status" }, "Searching people…"),
    !loading && query.trim().length < 2 && h("p", { className: "muted friend-discovery-hint" }, "Enter at least 2 characters to search."),
    !loading && query.trim().length >= 2 && !error && !results.length && h("p", { className: "muted friend-discovery-hint" }, "No people found. Check the spelling or try another name."),
    results.map((person) => {
      const id = person.id || person._id;
      const status = person.connectionStatus;
      const action = status === "friends" ? "Connected" : status === "pending-sent" ? "Request sent" : status === "pending-received" ? "Check notifications" : person.requestAllowed === false ? "Requests unavailable" : "Add friend";
      return h("div", { className: "friend-result", key: id }, h(Avatar, { name: person.name, src: person.avatarUrl, className: "avatar friend-result-avatar" }), h("div", { className: "friend-result-copy" }, h("b", null, person.name), person.story && h("small", { className: "muted" }, person.story), person.mutualFriendsCount > 0 && h("small", { className: "muted" }, person.mutualFriendsCount + (person.mutualFriendsCount === 1 ? " mutual friend" : " mutual friends"))), status === "none" ? h("button", { type: "button", className: "btn btn-soft friend-result-action", disabled: sending === id || person.requestAllowed === false, onClick: () => request(person) }, h(UserPlus, { size: 14 }), sending === id ? "Sending..." : action) : status === "pending-received" ? h("button", { type: "button", className: "btn btn-soft friend-result-action", onClick: () => { history.pushState({}, "", "/notifications"); dispatchEvent(new PopStateEvent("popstate")); } }, action, h(ArrowRight, { size: 14 })) : h("span", { className: "friend-result-status" }, action));
    }));
}

export default FriendDiscovery;
