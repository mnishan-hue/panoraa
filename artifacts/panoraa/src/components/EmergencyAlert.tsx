import { motion, AnimatePresence } from "framer-motion";
import { AlertTriangle, Radio, ShieldAlert } from "lucide-react";
import type { Aircraft } from "@/lib/aircraft";

const SQUAWK_INFO: Record<string, { label: string; sub: string; icon: React.ReactNode; cls: string }> = {
  "7700": {
    label: "GENERAL EMERGENCY",
    sub: "Aircraft declared emergency",
    icon: <AlertTriangle className="w-4 h-4" />,
    cls: "bg-red-950/80 border-red-500/60 text-red-300",
  },
  "7600": {
    label: "RADIO FAILURE",
    sub: "Aircraft lost communications (NORDO)",
    icon: <Radio className="w-4 h-4" />,
    cls: "bg-amber-950/80 border-amber-500/60 text-amber-300",
  },
  "7500": {
    label: "HIJACK",
    sub: "Unlawful interference declared",
    icon: <ShieldAlert className="w-4 h-4" />,
    cls: "bg-red-950/80 border-red-500/60 text-red-300",
  },
};

interface Props {
  aircraft: Aircraft[];
}

export function EmergencyAlert({ aircraft }: Props) {
  const emergencies = aircraft.filter((ac) => ac.squawk && SQUAWK_INFO[ac.squawk]);
  return (
    <AnimatePresence>
      {emergencies.map((ac) => {
        const info = SQUAWK_INFO[ac.squawk!]!;
        const flight = ac.flight?.trim() || ac.hex.toUpperCase();
        return (
          <motion.div
            key={ac.hex}
            initial={{ y: -40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -40, opacity: 0 }}
            transition={{ type: "spring", stiffness: 400, damping: 30 }}
            className={`flex items-center gap-3 px-4 py-2.5 border-b text-xs font-semibold backdrop-blur-xl z-50 ${info.cls}`}
          >
            <span className="relative flex shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-50 bg-current" />
              <span className="relative inline-flex">{info.icon}</span>
            </span>
            <span className="font-mono font-bold text-base tracking-wider">{ac.squawk}</span>
            <span className="font-bold uppercase tracking-wide">{info.label}</span>
            <span className="opacity-60">·</span>
            <span className="font-['Space_Grotesk'] font-bold">{flight}</span>
            {ac.typeName && <span className="opacity-50">{ac.typeName}</span>}
            <span className="opacity-60">·</span>
            <span className="opacity-60 font-normal">{info.sub}</span>
          </motion.div>
        );
      })}
    </AnimatePresence>
  );
}
