"use client";

// In-app notifications for every role.
import Link from "next/link";
import { useState } from "react";
import { useApi, fetchJson } from "@/lib/client";
import { PageHeader, Button, Card } from "@/components/ui/primitives";
import { LoadingBlock, EmptyState, ErrorState } from "@/components/ui/feedback";
import { timeAgo } from "@/lib/format";
import { Icon, type IconName } from "@/components/ui/Icon";

interface NotificationRow {
  id: string;
  type: string;
  title: string;
  body: string;
  link: string | null;
  readAt: string | null;
  createdAt: string;
}

function typeIcon(type: string): IconName {
  switch (type) {
    case "REQUEST": return "mail";
    case "ORDER": return "package";
    case "SHARE": return "share";
    case "REVIEW": return "star";
    case "LISTING": return "store";
    case "MODERATION": return "shield";
    case "ACCOUNT": return "user";
    case "MEASUREMENT": return "ruler";
    default: return "bell";
  }
}

export default function NotificationsPage() {
  const { data, error, loading, reload } = useApi<{
    notifications: NotificationRow[];
    unreadCount: number;
  }>("/api/notifications");

  const markAll = async () => {
    await fetchJson("/api/notifications", { json: { all: true } });
    reload();
  };

  const markOne = async (id: string) => {
    await fetchJson("/api/notifications", { json: { id } });
    reload();
  };

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Notifications"
        subtitle={data ? `${data.unreadCount} unread` : undefined}
        actions={
          data && data.unreadCount > 0 ? (
            <Button variant="outline" size="sm" onClick={markAll}>Mark all as read</Button>
          ) : undefined
        }
      />

      {loading ? (
        <LoadingBlock />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !data || data.notifications.length === 0 ? (
        <EmptyState icon="bell" title="No notifications yet" body="Updates about requests, orders and measurement sharing will appear here." />
      ) : (
        <Card className="divide-y divide-line overflow-hidden">
          {data.notifications.map((n) => (
            <div
              key={n.id}
              className={`flex items-start gap-4 px-5 py-4 ${!n.readAt ? "bg-gold-soft/40" : ""}`}
            >
              <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${!n.readAt ? "bg-ink text-white" : "bg-warm-deep text-muted"}`}>
                <Icon name={typeIcon(n.type)} size={16} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className={`text-[14px] ${!n.readAt ? "font-semibold text-ink" : "font-medium text-ink-soft"}`}>{n.title}</p>
                  <span className="text-[12px] text-faint">{timeAgo(n.createdAt)}</span>
                </div>
                <p className="mt-0.5 text-[13px] leading-relaxed text-muted">{n.body}</p>
                <div className="mt-1.5 flex items-center gap-3">
                  {n.link && (
                    <Link href={n.link} onClick={() => !n.readAt && markOne(n.id)} className="link-gold inline-flex items-center gap-1 text-[12.5px] font-medium">
                      Open <Icon name="arrow-right" size={12} />
                    </Link>
                  )}
                  {!n.readAt && (
                    <button onClick={() => markOne(n.id)} className="text-[12px] text-faint hover:text-ink">
                      Mark as read
                    </button>
                  )}
                </div>
              </div>
              {!n.readAt && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-gold" aria-hidden="true" />}
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
