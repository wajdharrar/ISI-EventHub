import { useEffect, useState, type MouseEvent } from "react";
import {
  Search,
  Bell,
  User as UserIcon,
  ClipboardCheck,
  X,
  Mailbox,
  ChevronDown,
  Send,
  Check,
  Clock,
  MapPin,
  Users,
  Zap,
  LogOut,
  TrendingDown,
} from "lucide-react";
import type { User } from "../../models/user";
import { graphqlRequest } from "../../api/graphql";
import isiLogo from "../../assets/logo_isi.png";

type BackendEventType = "WORKSHOP" | "JPO" | "HACKATHON";
type BackendRequestStatus = "PENDING" | "APPROVED" | "REJECTED";

interface BackendEventRequest {
  id: string;
  title: string;
  description: string;
  eventType: BackendEventType | string;
  proposedStart: string;
  proposedEnd: string;
  location: string;
  capacity: number;
  status: BackendRequestStatus | string;
  rejectionReason?: string | null;
  createdAt: string;
  reviewedAt?: string | null;
  user: {
    id: string;
    fullName: string;
    email: string;
  };
}

interface QueueProposal {
  id: string;
  shortId: string;
  title: string;
  type: "Hackathon" | "Workshop" | "JPO";
  hot: boolean;
  date: string;
  venue: string;
  quota: number;
  org: string;
  email: string;
  note: string;
}

interface AdminDashboardProps {
  user?: User;
  onLogout?: () => void;
}

const categories = [
  "Room Conflict / Schedule Clash",
  "Insufficient Budget Justification",
  "Missing Academic Supervisor",
  "Security / Safety Non-Compliance",
  "Overlaps with Exam Period",
  "Incomplete Proposal Dossier",
];

const defaultReason =
  "The requested room or lab is unavailable on the selected date due to academic scheduling. Please propose an alternative room or time slot.";

const filterOptions = ["All", "Hackathon", "Workshop", "JPO", "High Priority"] as const;
type FilterOption = (typeof filterOptions)[number];

function mapEventTypeLabel(rawType?: string): QueueProposal["type"] {
  const upper = (rawType ?? "WORKSHOP").toUpperCase();
  if (upper === "HACKATHON") return "Hackathon";
  if (upper === "JPO") return "JPO";
  return "Workshop";
}

function mapPendingRequest(req: BackendEventRequest): QueueProposal {
  const formattedDate = req.proposedStart
    ? req.proposedStart.slice(0, 10)
    : req.createdAt
      ? req.createdAt.slice(0, 10)
      : "Scheduled";

  return {
    id: req.id,
    shortId: req.id.slice(0, 8).toUpperCase(),
    title: req.title,
    type: mapEventTypeLabel(req.eventType),
    hot: req.capacity >= 100,
    date: formattedDate,
    venue: req.location,
    quota: req.capacity,
    org: req.user?.fullName ?? "ISI Organizer",
    email: req.user?.email ?? "organizer@isi.utm.tn",
    note: req.description ?? "Submitted for Scientific Board & Deanery review.",
  };
}

function fetchAllEventRequests(): Promise<{ eventRequests: BackendEventRequest[] }> {
  return graphqlRequest<{ eventRequests: BackendEventRequest[] }>(`
    query GetAllEventRequestsForAdmin {
      eventRequests {
        id
        title
        description
        eventType
        proposedStart
        proposedEnd
        location
        capacity
        status
        rejectionReason
        createdAt
        reviewedAt
        user {
          id
          fullName
          email
        }
      }
    }
  `);
}

function mutateReviewEventRequest(
  requestId: string,
  approved: boolean,
  rejectionReason?: string
): Promise<{ reviewEventRequest: BackendEventRequest }> {
  return graphqlRequest<{ reviewEventRequest: BackendEventRequest }>(
    `
      mutation ReviewEventRequest(
        $requestId: ID!
        $approved: Boolean!
        $rejectionReason: String
      ) {
        reviewEventRequest(
          requestId: $requestId
          approved: $approved
          rejectionReason: $rejectionReason
        ) {
          id
          title
          status
          rejectionReason
          reviewedAt
        }
      }
    `,
    { requestId, approved, rejectionReason }
  );
}

export default function AdminDashboard({ user, onLogout }: AdminDashboardProps) {
  const [queue, setQueue] = useState<QueueProposal[]>([]);
  const [counts, setCounts] = useState({ approved: 0, rejected: 0 });
  const [loading, setLoading] = useState<boolean>(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterOption>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [target, setTarget] = useState<QueueProposal | null>(null);
  const [category, setCategory] = useState<string>(categories[0]);
  const [reason, setReason] = useState<string>(defaultReason);
  const [ccDept, setCcDept] = useState<boolean>(true);
  const [touched, setTouched] = useState<boolean>(false);
  const [toast, setToast] = useState<string>("");

  const displayName = user?.fullName ?? "Dr. Selim Ben Ammar";
  const displayEmail = user?.email ?? "selim.ammar@isi.utm.tn";

  const loadProposals = async () => {
    setLoading(true);
    try {
      const res = await fetchAllEventRequests();
      const all = res.eventRequests ?? [];

      const approved = all.filter((r) => r.status.toUpperCase() === "APPROVED").length;
      const rejected = all.filter((r) => r.status.toUpperCase() === "REJECTED").length;
      const pending = all
        .filter((r) => r.status.toUpperCase() === "PENDING")
        .map(mapPendingRequest);

      setCounts({ approved, rejected });
      setQueue(pending);
    } catch (err: unknown) {
      setToast(
        err instanceof Error
          ? `Failed to load proposals: ${err.message}`
          : "Failed to load proposals from backend."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadProposals();
  }, []);

  const openRefuse = (item: QueueProposal) => {
    setTarget(item);
    setCategory(categories[0]);
    setReason(defaultReason);
    setCcDept(true);
    setTouched(false);
  };

  const close = () => setTarget(null);

  useEffect(() => {
    if (!target) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [target]);

  const approve = async (item: QueueProposal) => {
    setBusyId(item.id);
    setToast("");
    try {
      await mutateReviewEventRequest(item.id, true);
      setQueue((q) => q.filter((x) => x.id !== item.id));
      setCounts((c) => ({ ...c, approved: c.approved + 1 }));
      setToast(`"${item.title}" approved and published as an Event.`);
    } catch (err: unknown) {
      setToast(
        err instanceof Error ? `Approval failed: ${err.message}` : "Approval failed."
      );
    } finally {
      setBusyId(null);
    }
  };

  const confirmRefuse = async () => {
    if (!target) return;
    setTouched(true);
    if (reason.trim().length < 10) return;

    const formattedReason = `[${category}] ${reason.trim()}${
      ccDept ? " (CC: Dept. Informatique & Facilities Officer)" : ""
    }`;

    setBusyId(target.id);
    setToast("");
    try {
      await mutateReviewEventRequest(target.id, false, formattedReason);
      setQueue((q) => q.filter((x) => x.id !== target.id));
      setCounts((c) => ({ ...c, rejected: c.rejected + 1 }));
      setToast(`Refusal sent to ${target.email} and saved to database.`);
      close();
    } catch (err: unknown) {
      setToast(
        err instanceof Error ? `Refusal failed: ${err.message}` : "Refusal failed."
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleOverlayMouseDown = (e: MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      close();
    }
  };

  const normalizedSearch = searchQuery.trim().toLowerCase();
  const shown = queue.filter((x) => {
    const matchesFilter =
      filter === "All" ? true : filter === "High Priority" ? x.hot : x.type === filter;
    if (!matchesFilter) return false;
    if (!normalizedSearch) return true;
    return (
      x.title.toLowerCase().includes(normalizedSearch) ||
      x.org.toLowerCase().includes(normalizedSearch) ||
      x.venue.toLowerCase().includes(normalizedSearch) ||
      x.shortId.toLowerCase().includes(normalizedSearch)
    );
  });

  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    <div className="pa">
      <header className="top">
        <div className="brand">
          <img src={isiLogo} alt="ISI - Institut Supérieur d'Informatique" />
          <div>
            <b>ISI EventHub</b>
            <small>Academic Core</small>
          </div>
        </div>
        <div className="search">
          <Search size={13} />
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search events, organizers..."
          />
        </div>
        <div className="spacer" />
        <div className="bell">
          <Bell size={16} />
          <i>{queue.length}</i>
        </div>
        <div className="me">
          <b>{displayName}</b>
          <span>{displayEmail}</span>
        </div>
        <div className="avatar">
          <UserIcon size={15} />
        </div>
      </header>

      <div className="shell">
        <aside className="side">
          <div className="ay">
            2026-2027 <span>Active Session</span>
          </div>
          <button type="button" className="nav on" onClick={() => void loadProposals()}>
            <ClipboardCheck size={13} /> Pending Approvals{" "}
            <em className="red">{queue.length}</em>
          </button>
          <div className="side-foot">
            {onLogout && (
              <button type="button" className="logout-btn" onClick={onLogout}>
                <LogOut size={11} /> Logout
              </button>
            )}
          </div>
        </aside>

        <main className="main">
          <div className="stats">
            <div className="stat">
              <div className="top2">
                Awaiting Decision{" "}
                {queue.some((q) => q.hot) && <span className="urgent">Urgent</span>}
              </div>
              <div className="num red">{pad(queue.length)}</div>
              <p>Pending review proposals</p>
            </div>
            <div className="stat">
              <div className="top2">Approved</div>
              <div className="num grn">{counts.approved}</div>
              <p>Approved proposals in database</p>
            </div>
            <div className="stat">
              <div className="top2">Rejected</div>
              <div className="num grn">{pad(counts.rejected)}</div>
              <p>Sent back with feedback</p>
            </div>
            <div className="stat dark">
              <div className="top2">Avg. Turnaround</div>
              <div className="num">
                1.4<small>Days</small>
              </div>
              <p>Review turnaround</p>
              <span className="delta">
                <TrendingDown size={10} /> -0.2 days
              </span>
            </div>
          </div>

          <div className="filters">
            {filterOptions.map((f) => (
              <button
                type="button"
                key={f}
                className={`fchip ${filter === f ? "on" : ""} ${
                  f === "High Priority" && filter !== f ? "hot" : ""
                }`}
                onClick={() => setFilter(f)}
              >
                {f === "High Priority" ? "⚡ High Priority" : f}
              </button>
            ))}
          </div>

          <div className="qh">
            <h2>
              Pending Approval Queue <span className="count">{shown.length} Items</span>
            </h2>
            <span className="sort">Synced with backend</span>
          </div>

          {toast && <div className="done">{toast}</div>}

          {loading && (
            <div className="empty">Loading pending proposals from backend...</div>
          )}

          {!loading && shown.length === 0 && (
            <div className="empty">No pending proposals match this filter.</div>
          )}

          {!loading &&
            shown.map((item) => (
              <article key={item.id} className={`item ${item.hot ? "hotb" : ""}`}>
                <div className="itop">
                  <div>
                    <div className="tags">
                      <span className="tag type">{item.type}</span>
                      {item.hot && (
                        <span className="tag hot">
                          <Zap size={8} /> High Priority
                        </span>
                      )}
                    </div>
                    <h3>{item.title}</h3>
                    <div className="meta">
                      <span>
                        <MapPin size={11} /> {item.venue}
                      </span>
                      <span>
                        <Users size={11} /> {item.quota} seats
                      </span>
                      <span>
                        <Clock size={11} /> {item.date}
                      </span>
                    </div>
                    <p className="org">
                      <b>{item.org}</b> ({item.email}) — {item.note}
                    </p>
                  </div>
                  <div className="btns">
                    <button
                      type="button"
                      className="btn"
                      disabled={busyId === item.id}
                      onClick={() => openRefuse(item)}
                    >
                      Refuse Dispatch
                    </button>
                    <button
                      type="button"
                      className="btn ok"
                      disabled={busyId === item.id}
                      onClick={() => void approve(item)}
                    >
                      <Check size={13} />{" "}
                      {busyId === item.id ? "Saving..." : "Approve Request"}
                    </button>
                  </div>
                </div>
              </article>
            ))}
        </main>
      </div>

      {/* REFUSAL MODAL */}
      {target && (
        <div className="overlay" onMouseDown={handleOverlayMouseDown}>
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="refuse-title"
          >
            <div className="mh">
              <div>
                <h3 id="refuse-title">Refuse Event Proposal: {target.title}</h3>
                <small>
                  Target ID: {target.shortId} | Date: {target.date}
                </small>
              </div>
              <button
                type="button"
                className="x"
                onClick={close}
                aria-label="Close"
              >
                <X size={16} />
              </button>
            </div>

            <div className="mb">
              <div className="alert">
                <Mailbox size={16} />
                <div>
                  <b>Official Administrative Dispatch:</b> A formal notification
                  containing this refusal justification will be saved to the
                  proposal and visible to the organizer (<code>{target.email}</code>).
                </div>
              </div>

              <div className="mlbl">
                <span>
                  Policy &amp; Administrative Category <span className="req">*</span>
                </span>
              </div>
              <div className="selwrap">
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <ChevronDown size={14} />
              </div>

              <div className="mlbl">
                <span>
                  Reason for Refusal <span className="req">*</span>
                </span>
                <small>Will be displayed on organizer dashboard</small>
              </div>
              <textarea
                className={`ta ${
                  touched && reason.trim().length < 10 ? "err" : ""
                }`}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
              {touched && reason.trim().length < 10 && (
                <div className="errmsg">
                  Please provide a justification (at least 10 characters).
                </div>
              )}

              <label className="cc">
                <input
                  type="checkbox"
                  checked={ccDept}
                  onChange={(e) => setCcDept(e.target.checked)}
                />
                CC Department Head (Dept. Informatique) &amp; Facilities Officer
                <em>AUTO-CC</em>
              </label>
            </div>

            <div className="mf">
              <button type="button" className="cancel" onClick={close}>
                Cancel
              </button>
              <button
                type="button"
                className="danger"
                disabled={busyId === target.id}
                onClick={() => void confirmRefuse()}
              >
                <Send size={13} />{" "}
                {busyId === target.id
                  ? "Submitting..."
                  : "Confirm Refusal & Notify Organizer"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}