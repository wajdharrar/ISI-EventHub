import React, { useState } from "react";
import type { LucideIcon } from "lucide-react";
import type { User } from "../../models/user";
import { submitEventRequest } from "../../services/eventService";
import {
  Bell,
  PlusCircle,
  ListChecks,
  Megaphone,
  Briefcase,
  Presentation,
  Building2,
  Code2,
  ShieldCheck,
  Info,
} from "lucide-react";
import MyEvents from "./myEvents";
import RagPostGenerator from "./postGenerator";
import isiLogo from "../../assets/logo_isi.png";

interface TaxonomyItem {
  id: string;
  title: string;
  sub: string;
  icon: LucideIcon;
  apiType: "WORKSHOP" | "JPO" | "HACKATHON";
}

interface OrganizerWorkspaceProps {
  user: User;
  onLogout: () => void;
  onNavigateMyEvents?: () => void;
  onNavigatePostGenerator?: () => void;
}

const taxonomy: TaxonomyItem[] = [
  {
    id: "workshop",
    title: "Workshop",
    sub: "Technical Labs",
    icon: Briefcase,
    apiType: "WORKSHOP",
  },
  {
    id: "jpo",
    title: "JPO Campus",
    sub: "Open Doors Day",
    icon: Building2,
    apiType: "JPO",
  },
  {
    id: "hackathon",
    title: "Hackathon",
    sub: "24h - 48h Sprint",
    icon: Code2,
    apiType: "HACKATHON",
  },
];

function toIsoLocalDateTime(value: string): string {
  return value.length === 16 ? `${value}:00` : value;
}

export default function OrganizerWorkspace({
  user,
  onLogout,
  onNavigateMyEvents,
  onNavigatePostGenerator,
}: OrganizerWorkspaceProps) {
  const [view, setView] = useState<"submit" | "my-events" | "post-generator">("submit");
  const [type, setType] = useState<string>("workshop");
  const [title, setTitle] = useState<string>("Autonomous Robotics & ROS2 Hands-on Challenge");
  const [scope, setScope] = useState<string>(
    "Hands-on architectural exploration of Robot Operating System (ROS2 Humble) for embedded navigation stacks. Participants will construct differential drive simulations and deploy LiDAR obstacle avoidance on physical TurtleBot kits in Amphithéâtre A."
  );
  const [start, setStart] = useState<string>("2026-12-05T09:00");
  const [end, setEnd] = useState<string>("2026-12-05T18:00");
  const [venue, setVenue] = useState<string>("Amphithéâtre A (Capacity: 250 - Projector, Full AV)");
  const [quota, setQuota] = useState<number>(60);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const handleOpenMyEvents = () => {
    setView("my-events");
    onNavigateMyEvents?.();
  };

  const handleOpenPostGenerator = () => {
    setView("post-generator");
    onNavigatePostGenerator?.();
  };

  if (view === "my-events") {
    return (
      <MyEvents
        user={user}
        onLogout={onLogout}
        onNavigateSubmit={() => setView("submit")}
        onNavigatePostGenerator={() => setView("post-generator")}
      />
    );
  }

  if (view === "post-generator") {
    return (
      <RagPostGenerator
        user={user}
        onLogout={onLogout}
        onNavigateSubmit={() => setView("submit")}
        onNavigateMyEvents={() => setView("my-events")}
      />
    );
  }

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setStatusMessage(null);

    const selectedTaxonomy = taxonomy.find((item) => item.id === type) ?? taxonomy[0];
    const numericCapacity = Number(quota);

    if (!Number.isFinite(numericCapacity) || numericCapacity < 1) {
      setStatusMessage("Expected quota must be at least 1.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await submitEventRequest(user.id, {
        title: title.trim(),
        description: scope.trim(),
        eventType: selectedTaxonomy.apiType,
        proposedStart: toIsoLocalDateTime(start),
        proposedEnd: toIsoLocalDateTime(end),
        location: venue,
        capacity: numericCapacity,
      });

      const created = res.submitEventRequest;
      setStatusMessage(
        `Submitted "${created.title}" (ID: ${created.id}, Status: ${created.status}).`
      );
    } catch (err: unknown) {
      setStatusMessage(
        err instanceof Error ? err.message : "Failed to submit event request."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="ow">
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
          <i>3</i>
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
          <button
            type="button"
            className="nav on"
            onClick={() => setView("submit")}
          >
            <PlusCircle size={13} /> Submit Event Request
          </button>
          <button
            type="button"
            className="nav"
            onClick={handleOpenMyEvents}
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

        {/* SCROLLABLE MAIN CONTENT */}
        <main className="main">
          <div className="hdr">
            <div className="ic">
              <Presentation size={18} />
            </div>
            <div>
              <h1>Organizer Workspace</h1>
              <p>
                Submit logistical and academic requisitions for review by the Scientific Board and
                Dean&apos;s Office.
              </p>
            </div>
          </div>

          <div className="form-wrap">
            <form className="card" onSubmit={submit}>
              <div className="ftop">
                <h2>Submit New Event Request</h2>
                <span className="step">Step 1 of 1</span>
              </div>
              <p className="fsub">
                Proposals undergo Administrator &amp; Dean Review before publishing to the live campus
                catalog.
              </p>

              <div className="lbl" style={{ marginTop: 0 }}>
                <span>
                  Event Taxonomy <span className="req">*</span>
                </span>
              </div>
              <div className="tax">
                {taxonomy.map(({ id, title: t, sub, icon: Icon }) => (
                  <button
                    type="button"
                    key={id}
                    className={`tx ${type === id ? "on" : ""}`}
                    onClick={() => setType(id)}
                  >
                    <Icon size={13} className="tico" />
                    <span className="dot" />
                    <b>{t}</b>
                    <small>{sub}</small>
                  </button>
                ))}
              </div>

              <div className="lbl">
                <span>
                  Proposal Designation / Title <span className="req">*</span>
                </span>
              </div>
              <input
                className="field"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />

              <div className="lbl">
                <span>
                  Program Scope &amp; Learning Objectives <span className="req">*</span>
                </span>
                <small>Markdown supported</small>
              </div>
              <textarea
                className="field"
                value={scope}
                onChange={(e) => setScope(e.target.value)}
                required
              />

              <div className="two">
                <div>
                  <div className="lbl">
                    <span>
                      Start Timestamp <span className="req">*</span>
                    </span>
                  </div>
                  <input
                    className="field"
                    type="datetime-local"
                    value={start}
                    onChange={(e) => setStart(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <div className="lbl">
                    <span>
                      Conclude Timestamp <span className="req">*</span>
                    </span>
                  </div>
                  <input
                    className="field"
                    type="datetime-local"
                    value={end}
                    onChange={(e) => setEnd(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="two venue-row">
                <div>
                  <div className="lbl">
                    <span>
                      Academic Hall / Venue Booking <span className="req">*</span>
                    </span>
                  </div>
                  <select
                    className="field"
                    value={venue}
                    onChange={(e) => setVenue(e.target.value)}
                  >
                    <option>Amphithéâtre A (Capacity: 250 - Projector, Full AV)</option>
                    <option>Amphithéâtre B (Capacity: 180 - Projector)</option>
                    <option>Lab Info 04 (Capacity: 40 - Workstations)</option>
                  </select>
                </div>
                <div>
                  <div className="lbl">
                    <span>
                      Expected Quota <span className="req">*</span>
                    </span>
                  </div>
                  <input
                    className="field"
                    type="number"
                    min={1}
                    value={quota}
                    onChange={(e) => setQuota(Number(e.target.value))}
                    required
                  />
                </div>
              </div>

              {statusMessage && <p className="status-msg">{statusMessage}</p>}

              <div className="actions">
                <p>
                  <Info size={12} style={{ flex: "none" }} /> Requires deanery sign-off (approx. 48h
                  turn-around)
                </p>
                <button
                  type="button"
                  className="draft"
                  onClick={() => setStatusMessage("Draft saved locally for this session.")}
                >
                  Save
                  <br />
                  Draft
                </button>
                <button type="submit" className="submit" disabled={submitting}>
                  <ShieldCheck size={14} />{" "}
                  {submitting ? (
                    "Submitting..."
                  ) : (
                    <>
                      Submit Proposal
                      <br />
                      for Approval
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </main>
      </div>
    </div>
  );
}