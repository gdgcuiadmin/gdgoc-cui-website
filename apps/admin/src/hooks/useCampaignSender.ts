import { useCallback, useEffect, useRef, useState } from "react";
import {
  claimRecipient,
  pendingEmails,
  recordResult,
  sendOne,
  setCampaignStatus,
  type Campaign,
} from "../lib/campaigns";

const DELAY_MS = 1000;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Sends a campaign from this tab: one API call per recipient, 1s apart.
 * Progress lives in Firestore, so closing the tab and resuming later is safe.
 */
export function useCampaignSender(campaign: Campaign | null) {
  const [running, setRunning] = useState(false);
  const stopRef = useRef(false);

  useEffect(() => {
    if (!running) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [running]);

  // Stop the loop when leaving the page.
  useEffect(() => () => void (stopRef.current = true), []);

  const start = useCallback(async () => {
    if (!campaign || running) return;
    stopRef.current = false;
    setRunning(true);
    try {
      await setCampaignStatus(campaign.id, "sending");
      for (const email of await pendingEmails(campaign.id)) {
        if (stopRef.current) break;
        const recipient = await claimRecipient(campaign.id, email);
        if (!recipient) continue; // another tab took it
        const result = await sendOne(campaign.sender, campaign.content, {
          name: recipient.name,
          email: recipient.email,
        });
        await recordResult(campaign.id, email, result);
        if (!stopRef.current) await sleep(DELAY_MS);
      }
      await setCampaignStatus(campaign.id, stopRef.current ? "paused" : "completed");
    } finally {
      setRunning(false);
    }
  }, [campaign, running]);

  const pause = useCallback(() => {
    stopRef.current = true;
  }, []);

  return { running, start, pause };
}
