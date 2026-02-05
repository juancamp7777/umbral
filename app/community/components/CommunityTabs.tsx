"use client";

import { useState } from "react";
import { useLang } from "../../context/LanguageContext";

type Tab = "feed" | "events" | "resources" | "members";

export default function CommunityTabs({
  children,
}: {
  children: (tab: Tab) => React.ReactNode;
}) {
  const { t } = useLang();

  const [activeTab, setActiveTab] = useState<Tab>("feed");

  return (
    <div className="community-tabs-wrapper">
      
      {/* TAB NAV */}
      <div className="community-tabs">
        <button
          className={activeTab === "feed" ? "tab active" : "tab"}
          onClick={() => setActiveTab("feed")}
        >
          {t.tabFeed}
        </button>

        <button
          className={activeTab === "events" ? "tab active" : "tab"}
          onClick={() => setActiveTab("events")}
        >
          {t.tabEvents}
        </button>

        <button
          className={activeTab === "resources" ? "tab active" : "tab"}
          onClick={() => setActiveTab("resources")}
        >
          {t.tabResources}
        </button>

        <button
          className={activeTab === "members" ? "tab active" : "tab"}
          onClick={() => setActiveTab("members")}
        >
          {t.tabMembers}
        </button>
      </div>

      {/* TAB CONTENT */}
      <div className="community-tab-content">
        {children(activeTab)}
      </div>

    </div>
  );
}
