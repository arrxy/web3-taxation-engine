"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import type { AppStatus, ExplainabilityContext, IngestResponse } from "@/types";

const HAS_UPLOADED_KEY = "crypto-tax-has-uploaded";
const WALLET_DATA_KEY = "crypto-tax-wallet-data";

interface AppStateValue {
  status: AppStatus;
  setStatus: (s: AppStatus) => void;
  lastPriceUpdate: Date | null;
  setLastPriceUpdate: (d: Date | null) => void;
  dataSources: ("binance" | "phantom" | "jupiter" | "truemarkets")[];
  explainability: ExplainabilityContext | null;
  setExplainability: (ctx: ExplainabilityContext | null) => void;
  explainabilityOpen: boolean;
  setExplainabilityOpen: (open: boolean) => void;
  hasUploaded: boolean;
  setHasUploaded: (v: boolean) => void;
  walletData: IngestResponse | null;
  setWalletData: (data: IngestResponse | null) => void;
}

const AppStateContext = createContext<AppStateValue | null>(null);

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<AppStatus>("ready");
  const [lastPriceUpdate, setLastPriceUpdate] = useState<Date | null>(() => new Date());
  const [dataSources] = useState<("binance" | "phantom" | "jupiter" | "truemarkets")[]>(["binance", "phantom", "jupiter", "truemarkets"]);
  const [explainability, setExplainability] = useState<ExplainabilityContext | null>(null);
  const [explainabilityOpen, setExplainabilityOpen] = useState(false);
  const [hasUploaded, setHasUploadedState] = useState(false);
  const [walletData, setWalletDataState] = useState<IngestResponse | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    setHasUploadedState(localStorage.getItem(HAS_UPLOADED_KEY) === "true");
    try {
      const raw = localStorage.getItem(WALLET_DATA_KEY);
      if (raw) setWalletDataState(JSON.parse(raw) as IngestResponse);
    } catch {
      localStorage.removeItem(WALLET_DATA_KEY);
    }
  }, []);

  const setHasUploaded = (v: boolean) => {
    setHasUploadedState(v);
    if (typeof window !== "undefined") {
      if (v) localStorage.setItem(HAS_UPLOADED_KEY, "true");
      else localStorage.removeItem(HAS_UPLOADED_KEY);
    }
  };

  const setWalletData = (data: IngestResponse | null) => {
    setWalletDataState(data);
    if (typeof window !== "undefined") {
      if (data) localStorage.setItem(WALLET_DATA_KEY, JSON.stringify(data));
      else localStorage.removeItem(WALLET_DATA_KEY);
    }
  };

  const value: AppStateValue = {
    status,
    setStatus,
    lastPriceUpdate,
    setLastPriceUpdate,
    dataSources,
    explainability,
    setExplainability,
    explainabilityOpen,
    setExplainabilityOpen,
    hasUploaded,
    setHasUploaded,
    walletData,
    setWalletData,
  };

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState() {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error("useAppState must be used within AppStateProvider");
  return ctx;
}
