"use client";
import React from "react";

export class ErrorSignal extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="p-10 border-2 border-red-500/20 bg-red-500/5 rounded-[40px] text-center animate-in fade-in">
          <p className="text-[10px] font-black text-red-500 uppercase tracking-[0.5em] animate-pulse">
            ⚠️ SEÑAL INTERRUMPIDA EN ESTE SECTOR // RECALIBRANDO...
          </p>
        </div>
      );
    }
    return this.props.children;
  }
}
