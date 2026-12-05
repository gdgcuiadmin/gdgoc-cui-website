"use client";

import { Pause, Play, RotateCcw, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import ConfirmAction from "@/components/admin/ConfirmAction";
import PageHeader from "@/components/admin/PageHeader";
import StatusBadge from "@/components/admin/StatusBadge";
import { Button } from "@/components/admin/ui/button";
import { cn } from "@/components/admin/utils";
import {
  deleteCampaign,
  pauseCampaign,
  retryCampaign,
  sendNext,
  startCampaign,
} from "@/server/actions/campaigns";
import type { CampaignDetail as Detail } from "@/server/queries/campaigns";

const SEND_GAP_MS = 1000;
const POLL_MS = 3000;
const FILTERS = ["all", "pending", "sending", "sent", "failed"] as const;
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Sends from this tab: one server call per recipient, a second apart. Progress is stored per
 * recipient, so pausing, closing the tab or resuming from another tab is safe.
 */
function useSender(campaignId: string) {
  const router = useRouter();
  const [running, setRunning] = useState(false);
  const stopRef = useRef(false);

  useEffect(() => {
    if (!running) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [running]);

  // Leaving the page stops the loop; the campaign stays "sending" until someone resumes or pauses it.
  useEffect(
    () => () => {
      stopRef.current = true;
    },
    [],
  );

  const start = useCallback(async () => {
    stopRef.current = false;
    setRunning(true);
    try {
      const started = await startCampaign(campaignId);
      if (!started.ok) return void toast.error(started.error);
      router.refresh();
      while (!stopRef.current) {
        const result = await sendNext(campaignId);
        if (!result.ok) {
          toast.error(result.error);
          break;
        }
        if (result.data.done) {
          if (result.data.reason === "finished") toast.success("Campaign finished.");
          break;
        }
        router.refresh();
        await sleep(SEND_GAP_MS);
      }
      if (stopRef.current) {
        const paused = await pauseCampaign(campaignId);
        if (!paused.ok) toast.error(paused.error);
      }
    } finally {
      setRunning(false);
      router.refresh();
    }
  }, [campaignId, router]);

  const pause = useCallback(() => {
    stopRef.current = true;
  }, []);

  return { running, start, pause };
}

export default function CampaignDetail({ campaign }: { campaign: Detail }) {
  const router = useRouter();
  const { running, start, pause } = useSender(campaign.id);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("all");

  const byStatus = (status: string) =>
    campaign.recipients.filter((r) => r.status === status).length;
  const pending = byStatus("pending");
  const stuck = byStatus("sending");
  const { totalCount: total, sentCount: sent, failedCount: failed } = campaign;
  const elsewhere = campaign.status === "sending" && !running;

  // Another tab (or person) is sending: keep this view up to date.
  useEffect(() => {
    if (!elsewhere) return;
    const timer = setInterval(() => router.refresh(), POLL_MS);
    return () => clearInterval(timer);
  }, [elsewhere, router]);

  const pauseElsewhere = async () => {
    const result = await pauseCampaign(campaign.id);
    if (!result.ok) toast.error(result.error);
    router.refresh();
  };

  const retry = async () => {
    const result = await retryCampaign(campaign.id);
    if (!result.ok) return void toast.error(result.error);
    toast.success(`${result.data.queued} queued again. Press Resume to send them.`);
    router.refresh();
  };

  const visible =
    filter === "all" ? campaign.recipients : campaign.recipients.filter((r) => r.status === filter);

  return (
    <>
      <PageHeader
        title={campaign.name}
        description={<StatusBadge status={campaign.status} />}
        actions={
          running ? (
            <Button variant="outline" onClick={pause}>
              <Pause /> Pause
            </Button>
          ) : elsewhere ? (
            <>
              <Button variant="outline" onClick={() => void pauseElsewhere()}>
                <Pause /> Pause
              </Button>
              <Button onClick={() => void start()}>
                <Play /> Send from this tab
              </Button>
            </>
          ) : (
            <>
              {failed + stuck > 0 && (
                <Button variant="outline" onClick={() => void retry()}>
                  <RotateCcw /> Retry {failed + stuck}
                </Button>
              )}
              {pending > 0 && (
                <Button onClick={() => void start()}>
                  <Play /> {sent + failed > 0 ? "Resume" : "Start sending"}
                </Button>
              )}
              <ConfirmAction
                trigger={
                  <Button variant="ghost" size="icon" aria-label="Delete campaign">
                    <Trash2 />
                  </Button>
                }
                title={`Delete “${campaign.name}”?`}
                description={
                  <p>
                    Its recipient list and sending history are deleted. Emails already sent
                    can&rsquo;t be unsent.
                  </p>
                }
                success="Campaign deleted."
                action={() => deleteCampaign(campaign.id)}
                onDone={() => router.push("/admin/email")}
              />
            </>
          )
        }
      />

      {running && (
        <p className="mt-6 rounded-md bg-brand-blue/10 px-4 py-3 text-sm">
          Sending from this tab. Keep it open. Pausing or closing it is safe, and you can resume
          later.
        </p>
      )}
      {elsewhere && (
        <p className="mt-6 rounded-md bg-warning/15 px-4 py-3 text-sm">
          This campaign is sending from another tab, or a tab closed mid-send. This page updates
          every few seconds.
        </p>
      )}

      <section className="mt-8 rounded-xl border bg-card p-6">
        <div className="flex flex-wrap justify-between gap-2 text-sm">
          <span>
            <span className="font-medium tabular-nums">{sent}</span> sent,{" "}
            <span className="tabular-nums">{failed}</span> failed,{" "}
            <span className="tabular-nums">{Math.max(total - sent - failed, 0)}</span> to go
          </span>
          <span className="text-muted-foreground tabular-nums">{total} total</span>
        </div>
        <div
          className="mt-3 flex h-2 overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-label="Sending progress"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={sent + failed}
        >
          <div
            className="bg-success transition-[width] duration-500"
            style={{ width: `${(sent / Math.max(total, 1)) * 100}%` }}
          />
          <div
            className="bg-destructive transition-[width] duration-500"
            style={{ width: `${(failed / Math.max(total, 1)) * 100}%` }}
          />
        </div>
        <dl className="mt-6 grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-[8rem_1fr]">
          <dt className="text-muted-foreground">From</dt>
          <dd>
            {campaign.senderName} &lt;{campaign.senderEmail}&gt;
          </dd>
          {campaign.replyTo && (
            <>
              <dt className="text-muted-foreground">Reply-to</dt>
              <dd>{campaign.replyTo}</dd>
            </>
          )}
          <dt className="text-muted-foreground">Subject</dt>
          <dd>{campaign.subject}</dd>
          {campaign.certificateTitle && (
            <>
              <dt className="text-muted-foreground">Attachment</dt>
              <dd>{campaign.certificateTitle} certificate, made out to each recipient</dd>
            </>
          )}
        </dl>
        <pre className="mt-4 max-h-64 overflow-y-auto rounded-lg bg-muted/50 p-4 font-sans text-sm whitespace-pre-wrap">
          {campaign.body}
        </pre>
      </section>

      <section className="mt-8 overflow-hidden rounded-xl border bg-card">
        <div
          className="flex flex-wrap gap-1.5 border-b p-3"
          role="group"
          aria-label="Filter recipients"
        >
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
              className={cn(
                "rounded-full px-3 py-1 text-sm text-muted-foreground capitalize hover:bg-accent",
                filter === f && "bg-primary text-primary-foreground hover:bg-primary",
              )}
            >
              {f}{" "}
              <span className="tabular-nums opacity-70">
                {f === "all" ? campaign.recipients.length : byStatus(f)}
              </span>
            </button>
          ))}
        </div>
        <div className="max-h-[32rem] overflow-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-card text-left text-xs text-muted-foreground">
              <tr>
                <th className="px-4 py-2 font-medium">Name</th>
                <th className="px-4 py-2 font-medium">Email</th>
                <th className="px-4 py-2 font-medium">Status</th>
                <th className="hidden px-4 py-2 font-medium md:table-cell">Error</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((r) => (
                <tr key={r.email} className="border-t">
                  <td className="px-4 py-2">{r.name}</td>
                  <td className="px-4 py-2 text-muted-foreground">{r.email}</td>
                  <td className="px-4 py-2">
                    <StatusBadge status={r.status} />
                  </td>
                  <td className="hidden px-4 py-2 text-xs text-destructive md:table-cell">
                    {r.error}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {visible.length === 0 && (
            <p className="px-4 py-8 text-center text-sm text-muted-foreground">No one here.</p>
          )}
        </div>
      </section>
    </>
  );
}
