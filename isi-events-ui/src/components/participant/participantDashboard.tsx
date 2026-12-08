import { useEffect, useState } from "react";
import type { User } from "../../models/user";
import type { LucideIcon } from "lucide-react";
import {
  Bell,
  CalendarDays,
  MapPin,
  Users,
  CheckCircle2,
  FileSearch,
  Sparkles,
  LogOut,
} from "lucide-react";
import {
  getApprovedEvents,
  registerForEvent,
} from "../../services/eventService";
import isiLogo from "../../assets/logo_isi.png";
import type { ApprovedEventRecord } from "../../models/approvedEventRecord";

type EventFilter = "ALL" | "WORKSHOP" | "JPO" | "HACKATHON";

interface CatalogCardItem {
  id: string;
  shortId: string;
  title: string;
  description: string;
  eventType: string;
  location: string;
  capacity: number;
  dateLabel: string;
  published: boolean;
  foot: Array<[string, LucideIcon]>;
}

interface ParticipantCatalogProps {
  user?: User;
  onLogout?: () => void;
  onRegistered?: (eventId: string) => void;
}

const filterTabs: Array<{ key: EventFilter; label: string }> = [
  { key: "ALL", label: "All Approved" },
  { key: "WORKSHOP", label: "Workshops" },
  { key: "JPO", label: "JPO Campus" },
  { key: "HACKATHON", label: "Hackathons" },
];

function mapApprovedEventToCard(record: ApprovedEventRecord): CatalogCardItem {
  const req = record.eventRequest;
  const dateLabel = req.proposedStart
    ? req.proposedStart.slice(0, 10)
    : "Scheduled";
  const normalizedType = (req.eventType || "WORKSHOP").toUpperCase();

  return {
    id: record.id,
    shortId: record.id.slice(0, 8).toUpperCase(),
    title: req.title,
    description: req.description,
    eventType: normalizedType,
    location: req.location,
    capacity: req.capacity,
    dateLabel,
    published: Boolean(record.isPublished),
    foot: [
      [req.location, MapPin],
      [dateLabel, CalendarDays],
      [`${req.capacity} seats`, Users],
    ],
  };
}

export default function ParticipantCatalog({
  user,
  onLogout,
  onRegistered,
}: ParticipantCatalogProps) {
  const [items, setItems] = useState<CatalogCardItem[]>([]);
  const [filter, setFilter] = useState<EventFilter>("ALL");
  const [loading, setLoading] = useState<boolean>(true);
  const [registeringId, setRegisteringId] = useState<string | null>(null);
  const [registeredIds, setRegisteredIds] = useState<string[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotice(null);

    getApprovedEvents()
      .then((res) => {
        if (!active) return;
        const list = res.approvedEvents ?? [];
        setItems(list.map(mapApprovedEventToCard));
      })
      .catch((err: unknown) => {
        if (!active) return;
        setNotice(
          err instanceof Error
            ? `Could not load approved events: ${err.message}`
            : "Could not load approved events from backend."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const filteredItems =
    filter === "ALL"
      ? items
      : items.filter((item) => item.eventType === filter);

  const workshopCount = items.filter((i) => i.eventType === "WORKSHOP").length;
  const jpoCount = items.filter((i) => i.eventType === "JPO").length;
  const hackathonCount = items.filter((i) => i.eventType === "HACKATHON").length;

  const handleRegisterClick = async (card: CatalogCardItem) => {
    if (!user?.id) {
      setNotice("Please sign in to register for an event.");
      return;
    }
    if (registeredIds.includes(card.id)) {
      setNotice(`You are already registered for "${card.title}".`);
      return;
    }

    setRegisteringId(card.id);
    setNotice(null);

    try {
      const res = await registerForEvent(user.id, card.id);
      const reg = res.registerForEvent;
      setRegisteredIds((prev) => (prev.includes(card.id) ? prev : [...prev, card.id]));
      setNotice(
        `Registered for "${card.title}" (Status: ${reg.status}, Pass ID: ${reg.id.slice(0, 8).toUpperCase()}).`
      );
      onRegistered?.(card.id);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Could not complete registration.";
      if (message.toLowerCase().includes("already registered")) {
        setRegisteredIds((prev) => (prev.includes(card.id) ? prev : [...prev, card.id]));
      }
      setNotice(message);
    } finally {
      setRegisteringId(null);
    }
  };

  return (
    <div className="my-events">
      <header className="top">
        <div className="brand">
          <img src={isiLogo} alt="ISI - Institut Supérieur d'Informatique" />
          <div>
            <b>ISI EventHub</b>
            <small>Participant Catalog</small>
          </div>
        </div>
        <div className="spacer" />
        <div className="bell">
          <Bell size={16} />
          <i>{items.length}</i>
        </div>
        {user && (
          <div className="me">
            <b>{user.fullName}</b>
            <span>{user.email}</span>
          </div>
        )}
        {onLogout && (
          <button type="button" className="logout-btn" onClick={onLogout}>
            <LogOut size={12} /> Logout
          </button>
        )}
      </header>

      <main
        className="main"
        style={{ width: "100%", maxWidth: 1080, margin: "0 auto" }}
      >
        <div className="hdr">
          <div className="ic">
            <Sparkles size={18} />
          </div>
          <div>
            <h1>Approved Campus Events</h1>
            <p>
              Browse approved workshops, JPO open days, and hackathons at Institut
              Supérieur d&apos;Informatique.
            </p>
          </div>
        </div>

        <div className="audit-wrap">
          {notice && (
            <div className="notice-banner" role="status">
              <span>{notice}</span>
              <button
                type="button"
                className="notice-dismiss"
                onClick={() => setNotice(null)}
              >
                Dismiss
              </button>
            </div>
          )}

          <div className="card">
            <div className="logh">
              <h3>
                <FileSearch size={15} /> Event Catalog Overview
              </h3>
              <span className="step">{filteredItems.length} Shown</span>
            </div>
            <div className="stats">
              <div className="stat">
                <b className="ok-num">{items.length}</b>Approved Events
              </div>
              <div className="stat">
                <b>{workshopCount}</b>Workshops
              </div>
              <div className="stat">
                <b>{jpoCount + hackathonCount}</b>JPO &amp; Hackathons
              </div>
            </div>
            <div
              style={{
                display: "flex",
                gap: 8,
                marginTop: 12,
                flexWrap: "wrap",
              }}
            >
              {filterTabs.map((tab) => (
                <button
                  type="button"
                  key={tab.key}
                  className={`card-action-btn ${filter === tab.key ? "on" : ""}`}
                  onClick={() => setFilter(tab.key)}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {loading && (
            <div className="card" style={{ marginTop: 12 }}>
              Loading approved events from database...
            </div>
          )}

          {!loading && filteredItems.length === 0 && (
            <div className="card" style={{ marginTop: 12 }}>
              No approved events available for this category right now.
            </div>
          )}

          {!loading &&
            filteredItems.map((item) => {
              const isRegistered = registeredIds.includes(item.id);
              const isBusy = registeringId === item.id;

              return (
                <div key={item.id} className="req-card ok">
                  <div className="rtop">
                    <div>
                      <div className="rid">
                        {item.shortId} • {item.eventType}
                      </div>
                      <div className="rtitle">{item.title}</div>
                    </div>
                    <span className="badge ok">
                      {isRegistered
                        ? "Registered"
                        : item.published
                          ? "Published"
                          : "Approved"}
                    </span>
                  </div>

                  <div className="rline">
                    <CheckCircle2
                      size={13}
                      style={{ flex: "none", marginTop: 1 }}
                    />
                    <div>
                      <b>Approved Event Details</b>
                      <small>{item.description}</small>
                    </div>
                  </div>

                  <div className="rfoot">
                    {item.foot.map(([text, FootIcon], idx) => (
                      <span key={`${item.id}-foot-${idx}`}>
                        <FootIcon size={11} /> {text}
                      </span>
                    ))}
                    <button
                      type="button"
                      className="card-action-btn"
                      disabled={isBusy || isRegistered}
                      onClick={() => void handleRegisterClick(item)}
                    >
                      {isBusy
                        ? "Registering..."
                        : isRegistered
                          ? "Registered"
                          : "Register"}
                    </button>
                  </div>
                </div>
              );
            })}
        </div>
      </main>
    </div>
  );
}