import { useEffect, useState } from "react";
import type { User } from "../../models/user";
import type { LucideIcon } from "lucide-react";
import {
  Bell,
  CalendarDays,
  PlusCircle,
  ListChecks,
  Megaphone,
  MapPin,
  Users,
  CheckCircle2,
  AlertTriangle,
  Copy,
  Hourglass,
  Lock,
  FileSearch,
} from "lucide-react";
import { getEventRequests } from "../../services/eventService";
import type { EventRequest } from "../../models/EventRequest";
import RagPostGenerator from "./postGenerator";
import isiLogo from "../../assets/logo_isi.png";

interface RequestItem {
  id: string;
  title: string;
  tone: "pending" | "ok" | "bad";
  badge: string;
  note?: [string, string];
  Icon?: LucideIcon;
  refuse?: string;
  foot: Array<[string, LucideIcon]>;
  action?: string;
}

interface MyEventsProps {
  user: User;
  onLogout: () => void;
  onNavigateSubmit?: () => void;
  onNavigatePostGenerator?: () => void;
}

function mapEventRequestToItem(req: EventRequest): RequestItem {
  const normalized = req.status.toUpperCase();
  const shortId = req.id.slice(0, 8).toUpperCase();

  if (normalized === "APPROVED") {
    return {
      id: shortId,
      title: req.title,
      tone: "ok",
      badge: "Approved",
      note: [
        "Approved by Scientific Board / Deanery",
        req.eventType ? `${req.eventType} • Published` : "Published to campus catalog",
      ],
      Icon: CheckCircle2,
      foot: [
        [req.location, MapPin],
        ...(req.proposedStart
          ? [[req.proposedStart.slice(0, 10), CalendarDays] as [string, LucideIcon]]
          : []),
      ],
    };
  }

  if (normalized === "REJECTED") {
    return {
      id: shortId,
      title: req.title,
      tone: "bad",
      badge: "Rejected",
      refuse:
        req.rejectionReason ||
        "Request was declined during administrative or academic review.",
      foot: [["Closed Docket", Lock]],
      action: "Duplicate & Reschedule",
    };
  }

  return {
    id: shortId,
    title: req.title,
    tone: "pending",
    badge: "Pending Review",
    note: [
      req.createdAt ? `Created ${req.createdAt.slice(0, 10)}` : "Awaiting review",
      "Under review by Scientific Board & Deanery",
    ],
    Icon: Hourglass,
    foot: [
      [req.location, MapPin],
      [`${req.capacity} cap.`, Users],
    ],
  };
}

export default function MyEvents({
  user,
  onLogout,
  onNavigateSubmit,
  onNavigatePostGenerator,
}: MyEventsProps) {
  const [view, setView] = useState<"list" | "post-generator">("list");
  const [requests, setRequests] = useState<RequestItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [activityNotice, setActivityNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);

    getEventRequests()
      .then((res) => {
        if (!active) return;
        const ownRequests = res.eventRequests.filter(
          (item) => !item.user?.id || item.user.id === user.id
        );
        setRequests(ownRequests.map(mapEventRequestToItem));
      })
      .catch((err: unknown) => {
        if (!active) return;
        setActivityNotice(
          err instanceof Error
            ? `Could not load proposals from backend: ${err.message}`
            : "Could not load proposals from backend."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user.id]);

  const handleOpenPostGenerator = () => {
    setView("post-generator");
    onNavigatePostGenerator?.();
  };

  if (view === "post-generator") {
    return (
      <RagPostGenerator
        user={user}
        onLogout={onLogout}
        onNavigateSubmit={onNavigateSubmit}
        onNavigateMyEvents={() => setView("list")}
      />
    );
  }

  const approvedCount = requests.filter((r) => r.tone === "ok").length;
  const pendingCount = requests.filter((r) => r.tone === "pending").length;
  const rejectedCount = requests.filter((r) => r.tone === "bad").length;

  const handleDuplicate = (item: RequestItem) => {
    const nextNum = 90 + requests.length;
    const copyItem: RequestItem = {
      id: `REQ-2026-0${nextNum}`,
      title: `${item.title} (Rescheduled Draft)`,
      tone: "pending",
      badge: "Pending Review",
      note: ["Cloned from rejected proposal", "Ready for Scientific Board review"],
      Icon: Hourglass,
      foot: item.foot,
    };
    setRequests((prev) => [copyItem, ...prev]);
    setActivityNotice(`Created draft ${copyItem.id} from ${item.id}.`);
  };

  return (
    <div className="my-events">
      {/* TOP BAR */}
      <header className="top">
        <div className="brand">
          <img src={isiLogo} alt="ISI - Institut Supérieur d'Informatique" />
          <div>
            <b>ISI EventHub</b>
            <small>Academic Core</small>
          </div>
        </div>
        <div className="spacer" />
        <div className="bell">
          <Bell size={16} />
          <i>{pendingCount}</i>
        </div>
        <div className="me">
          <b>{user.fullName}</b>
          <span>{user.email}</span>
        </div>
      </header>

      <div className="shell">
        {/* STICKY SIDEBAR */}
        <aside className="side">
          <div className="ay">
            2026-2027 <span>Active Session</span>
          </div>
          <button type="button" className="nav" onClick={onNavigateSubmit}>
            <PlusCircle size={13} /> Submit Event Request
          </button>
          <button
            type="button"
            className="nav on"
            onClick={() => setView("list")}
          >
            <ListChecks size={13} /> My Event Proposals
          </button>
          <button
            type="button"
            className="nav"
            onClick={handleOpenPostGenerator}
          >
            <Megaphone size={13} /> Post Generator <em>AI</em>
          </button>
          <div className="side-foot">
            <button type="button" className="logout-btn" onClick={onLogout}>
              Logout
            </button>
          </div>
        </aside>

        {/* SCROLLABLE AUDIT LOG */}
        <main className="main">
          <div className="hdr">
            <div className="ic">
              <ListChecks size={18} />
            </div>
            <div>
              <h1>My Event Proposals</h1>
              <p>
                Track Scientific Board &amp; Deanery review decisions, feedback, and published
                campus events.
              </p>
            </div>
            {onNavigateSubmit && (
              <button
                type="button"
                className="new-req-btn"
                onClick={onNavigateSubmit}
              >
                <PlusCircle size={13} /> New Request
              </button>
            )}
          </div>

          <div className="audit-wrap">
            {activityNotice && (
              <div className="notice-banner" role="status">
                <span>{activityNotice}</span>
                <button
                  type="button"
                  className="notice-dismiss"
                  onClick={() => setActivityNotice(null)}
                >
                  Dismiss
                </button>
              </div>
            )}

            <div className="card">
              <div className="logh">
                <h3>
                  <FileSearch size={15} /> Proposal Audit Log
                </h3>
                <span className="step">{requests.length} Records</span>
              </div>
              <div className="stats">
                <div className="stat">
                  <b className="ok-num">{approvedCount}</b>Approved
                </div>
                <div className="stat">
                  <b>{pendingCount}</b>In Review
                </div>
                <div className="stat">
                  <b className="bad-num">{rejectedCount}</b>Rejected
                </div>
              </div>
            </div>

            {loading && (
              <div className="card" style={{ marginTop: 12 }}>
                Loading event proposals from database...
              </div>
            )}

            {!loading && requests.length === 0 && (
              <div className="card" style={{ marginTop: 12 }}>
                No event proposals found for your account yet. Click <b>New Request</b> or{" "}
                <b>Submit Event Request</b> to create one.
              </div>
            )}

            {!loading &&
              requests.map((r, rIdx) => {
                const NoteIcon = r.Icon;
                return (
                  <div key={`${r.id}-${rIdx}`} className={`req-card ${r.tone}`}>
                    <div className="rtop">
                      <div>
                        <div className="rid">{r.id}</div>
                        <div className="rtitle">{r.title}</div>
                      </div>
                      <span className={`badge ${r.tone}`}>{r.badge}</span>
                    </div>

                    {r.note && NoteIcon && (
                      <div className="rline">
                        <NoteIcon size={13} style={{ flex: "none", marginTop: 1 }} />
                        <div>
                          <b>{r.note[0]}</b>
                          <small>{r.note[1]}</small>
                        </div>
                      </div>
                    )}

                    {r.refuse && (
                      <div className="refuse">
                        <b>
                          <AlertTriangle size={11} /> Refusal Reason &amp; Feedback
                        </b>
                        {r.refuse}
                      </div>
                    )}

                    <div className="rfoot">
                      {r.foot.map(([text, FootIcon], idx) => (
                        <span key={`${r.id}-${rIdx}-foot-${idx}`}>
                          <FootIcon size={11} /> {text}
                        </span>
                      ))}
                      {r.action && (
                        <button
                          type="button"
                          className="card-action-btn"
                          onClick={() => handleDuplicate(r)}
                        >
                          {r.action} <Copy size={11} />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
          </div>
        </main>
      </div>
    </div>
  );
}