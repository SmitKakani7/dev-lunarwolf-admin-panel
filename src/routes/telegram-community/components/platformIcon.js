"use client";
import React from "react";
import {
  Send,
  MessageSquare,
  MessageCircle,
  Youtube,
  Instagram,
  Facebook,
  Linkedin,
  Globe,
  Users,
} from "lucide-react";

/**
 * Choose a community icon from `platform` (case-insensitive),
 * returning a clean default icon for unrecognized platforms.
 */
export function PlatformIcon({ platform, size = 22 }) {
  const key = String(platform || "").trim().toLowerCase();

  if (key.includes("telegram") || key === "tg") {
    return <Send size={size} style={{ color: "#38bdf8" }} />;
  }
  if (key.includes("discord")) {
    return <MessageSquare size={size} style={{ color: "#818cf8" }} />;
  }
  if (key.includes("whatsapp") || key === "wa") {
    return <MessageCircle size={size} style={{ color: "#34d399" }} />;
  }
  if (key.includes("youtube") || key === "yt") {
    return <Youtube size={size} style={{ color: "#f87171" }} />;
  }
  if (key.includes("instagram") || key === "ig") {
    return <Instagram size={size} style={{ color: "#f472b6" }} />;
  }
  if (key.includes("facebook") || key === "fb") {
    return <Facebook size={size} style={{ color: "#60a5fa" }} />;
  }
  if (key.includes("linkedin")) {
    return <Linkedin size={size} style={{ color: "#38bdf8" }} />;
  }
  if (key === "x" || key.includes("twitter")) {
    return <Globe size={size} style={{ color: "#cbd5e1" }} />;
  }

  return <Users size={size} style={{ color: "var(--primary)" }} />;
}
