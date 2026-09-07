import { useEffect, useState } from "react";
import {
  disconnectSlack,
  getSlackStatus,
  slackConnectUrl,
} from "../services/slack.service";

export function SlackConnectButton() {
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    getSlackStatus()
      .then((data) => {
        setConnected(data.connected);
      })
      .catch(() => {
        setConnected(false);
      });
  }, []);

  async function handleDisconnect() {
    try {
      await disconnectSlack();
      setConnected(false);
    } catch (error) {
      console.error("Failed to disconnect Slack:", error);
    }
  }

  if (connected) {
    return (
      <button
        onClick={handleDisconnect}
        className="rounded-md border border-slate-300 px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-50"
      >
        Slack connected · Disconnect
      </button>
    );
  }

  return (
    <a
      href={slackConnectUrl()}
      className="rounded-md border border-slate-300 px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-50"
    >
      Connect Slack
    </a>
  );
}