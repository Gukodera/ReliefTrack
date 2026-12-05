import { Boxes, CalendarDays, ClipboardCheck, LayoutDashboard, Sparkles, UsersRound } from "lucide-react";

export const sections = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "households", label: "Household Registry", icon: UsersRound },
  { id: "operations", label: "Relief Operations", icon: CalendarDays },
  { id: "claims", label: "Claims", icon: ClipboardCheck },
  { id: "inventory", label: "Pack Inventory", icon: Boxes },
  { id: "reports", label: "AI Report", icon: Sparkles }
] as const;

export type Section = typeof sections[number]["id"];
