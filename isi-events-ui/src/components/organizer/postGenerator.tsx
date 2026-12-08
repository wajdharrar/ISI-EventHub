import { useEffect, useState, type ComponentType } from "react";
import {
  Bell,
  PlusCircle,
  ListChecks,
  Megaphone,
  Sparkles,
  ChevronDown,
  MessageCircle,
  Plus,
  Globe,
  ThumbsUp,
  MessageSquare,
  Repeat2,
  Send,
  Copy,
  Wand2,
  CheckCircle2,
  Check,
  Loader2,
  Camera,
  Share2,
  Briefcase,
  LogOut,
  AlertCircle,
} from "lucide-react";
import type { User } from "../../models/user";
import isiLogo from "../../assets/logo_isi.png";

type LangCode = "fr" | "en" | "ar";
type ChannelId = "linkedin" | "facebook" | "instagram" | "discord";

interface EventDossier {
  id: string;
  label: string;
  dossier: string;
  eventType?: string;
}

interface ChannelOption {
  id: ChannelId;
  t: string;
  s: string;
  Icon: ComponentType<{ size?: number }>;
}

interface CopyVariant {
  title: string;
  intro: string;
  factsT: string;
  facts: [string, string][];
  body: string;
  cta: string;
}

interface RagPostGeneratorProps {
  user?: User;
  onLogout?: () => void;
  onNavigateSubmit?: () => void;
  onNavigateMyEvents?: () => void;
}

interface ChannelPostResult {
  channel: ChannelId;
  content: string;
}

interface GenerateEventPostsData {
  generateEventPosts: {
    posts: ChannelPostResult[];
    retrievedSources: string[];
  };
}

interface EventsQueryData {
  events: {
    id: string;
    isPublished: boolean;
    eventRequest: {
      title: string;
      description: string;
      eventType: string;
      proposedStart: string;
      proposedEnd: string;
      location: string;
      capacity: number;
    };
  }[];
}

const GRAPHQL_ENDPOINT =
  import.meta.env.VITE_GRAPHQL_URL ?? "http://localhost:8080/graphql";

async function gqlRequest<T>(
  query: string,
  variables?: Record<string, unknown>
): Promise<T> {
  const res = await fetch(GRAPHQL_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables }),
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: ${res.statusText}`);
  }

  const json = await res.json();
  if (json.errors?.length) {
    throw new Error(json.errors[0].message || "GraphQL request failed");
  }
  return json.data as T;
}

const fallbackEvents: EventDossier[] = [
  {
    id: "hack",
    label: "ISI Annual Hackathon 2024: GreenTech & Smart Campus",
    dossier: "Dossier #REQ-2025-089 • Amphithéâtre A + Hall Central",
    eventType: "HACKATHON",
  },
  {
    id: "web3",
    label: "ISI Web3 & Decentralized Apps Workshop",
    dossier: "Dossier #REQ-2025-072 • Lab Info 04",
    eventType: "WORKSHOP",
  },
  {
    id: "py",
    label: "Python for Data Science Bootcamp",
    dossier: "Dossier #REQ-2025-054 • Amphithéâtre B",
    eventType: "WORKSHOP",
  },
];

const grounding: [string, number][] = [
  ["ISI & UTM Institutional Editorial Charter", 12],
  ["Approved EventRequest Specs (Dates, Venue, Capacity)", 8],
  ["Channel Tone & Formatting Guidelines", 6],
  ["Strict Anti-Hallucination Grounding Policy", 4],
];

const channels: ChannelOption[] = [
  { id: "linkedin", t: "LinkedIn Pro", s: "Industry & Alumni", Icon: Briefcase },
  { id: "facebook", t: "Facebook Campus", s: "Student Body & Clubs", Icon: Share2 },
  { id: "instagram", t: "Instagram Story", s: "Visual carousel", Icon: Camera },
  { id: "discord", t: "Discord / Telegram", s: "Tech Club Devs", Icon: MessageCircle },
];

const personas = [
  "High-Impact & Inspiring",
  "Formal & Institutional",
  "Friendly & Student-Oriented",
];

const LINK = "https://eventhub.isi.utm.tn";

const fallbackCopy: Record<LangCode, CopyVariant> = {
  fr: {
    title: "📢 [APPEL À CANDIDATURES] ISI Annual Hackathon : GreenTech & Smart Campus !",
    intro:
      "L'Institut Supérieur d'Informatique (ISI), en partenariat avec l'Université de Tunis El Manar, lance officiellement les inscriptions pour son événement technologique.",
    factsT: "Détails & Déroulement Officiel :",
    facts: [
      ["Date & Format", "Selon le calendrier officiel publié sur ISI EventHub."],
      ["Lieu", "Campus ISI, Ariana — Amphithéâtre & Labs."],
    ],
    body: "💡 Vous êtes étudiant(e) en informatique, ingénierie logicielle ou intelligence artificielle ? Rejoignez-nous et participez à cette édition !",
    cta: "📝 Formulaire de candidature via le portail officiel ISI EventHub :",
  },
  en: {
    title: "📢 [CALL FOR APPLICATIONS] ISI Campus Tech Event!",
    intro:
      "The Institut Supérieur d'Informatique (ISI), in partnership with the University of Tunis El Manar, officially opens registrations for its upcoming campus event.",
    factsT: "Official Details & Schedule:",
    facts: [
      ["Date & Format", "As scheduled on the official ISI EventHub portal."],
      ["Venue", "ISI Campus, Ariana."],
    ],
    body: "💡 Are you a student in computer science, software engineering, or AI? Join us and take part in this edition!",
    cta: "📝 Apply through the official ISI EventHub portal:",
  },
  ar: {
    title: "📢 [دعوة للمشاركة] تظاهرة المعهد العالي للإعلامية (ISI)!",
    intro:
      "يعلن المعهد العالي للإعلامية بالشراكة مع جامعة تونس المنار عن فتح باب التسجيل في تظاهرته الجامعية القادمة.",
    factsT: "التفاصيل الرسمية:",
    facts: [
      ["التاريخ", "حسب الرزنامة الرسمية على بوابة ISI EventHub."],
      ["المكان", "المعهد العالي للإعلامية، أريانة."],
    ],
    body: "💡 هل أنت طالب في الإعلامية أو هندسة البرمجيات أو الذكاء الاصطناعي؟ انضم إلينا وشارك في هذه الدورة!",
    cta: "📝 رابط التسجيل عبر بوابة ISI EventHub:",
  },
};

export default function RagPostGenerator({
  user,
  onLogout,
  onNavigateSubmit,
  onNavigateMyEvents,
}: RagPostGeneratorProps) {
  const [eventList, setEventList] = useState<EventDossier[]>(fallbackEvents);
  const [eventId, setEventId] = useState<string>(fallbackEvents[0].id);
  const [sel, setSel] = useState<ChannelId[]>(["linkedin", "facebook"]);
  const [persona, setPersona] = useState<string>(personas[0]);
  const [lang, setLang] = useState<LangCode>("fr");
  const [directives, setDirectives] = useState<string>(
    "Announce opening of registrations. Highlight key takeaways, student participation, and registration details."
  );
  const [tags, setTags] = useState<string[]>([
    "#ISI",
    "#UTM",
    "#ISIEventHub",
    "#TunisieTech",
  ]);
  const [generating, setGenerating] = useState<boolean>(false);
  const [publishing, setPublishing] = useState<boolean>(false);
  const [generated, setGenerated] = useState<boolean>(false);
  const [postsByChannel, setPostsByChannel] = useState<
    Partial<Record<ChannelId, string>>
  >({});
  const [retrievedSources, setRetrievedSources] = useState<string[]>([]);
  const [tab, setTab] = useState<ChannelId>("linkedin");
  const [toast, setToast] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState<string>("");

  // Load approved events from Spring GraphQL backend
  useEffect(() => {
    let cancelled = false;

    gqlRequest<EventsQueryData>(`
      query {
        events {
          id
          isPublished
          eventRequest {
            title
            description
            eventType
            proposedStart
            proposedEnd
            location
            capacity
          }
        }
      }
    `)
      .then((data) => {
        if (cancelled || !data.events?.length) return;
        const mapped: EventDossier[] = data.events.map((ev) => ({
          id: ev.id,
          label: ev.eventRequest.title,
          dossier: `Event #${ev.id.slice(0, 8)} • ${ev.eventRequest.location} • ${ev.eventRequest.proposedStart}`,
          eventType: ev.eventRequest.eventType,
        }));
        setEventList(mapped);
        setEventId(mapped[0].id);
      })
      .catch(() => {
        // Keeps fallbackEvents if backend is offline or has no events yet
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const displayName = user?.fullName ?? "Dr. Selim Ben Ammar";
  const displayEmail = user?.email ?? "selim.ammar@isi.utm.tn";
  const currentEvent =
    eventList.find((e) => e.id === eventId) ?? eventList[0];
  const currentCopy = fallbackCopy[lang];
  const dir = lang === "ar" ? "rtl" : "ltr";

  const fallbackBodyText = `${currentCopy.title}\n\n${currentCopy.intro}\n\n${
    currentCopy.factsT
  }\n${currentCopy.facts.map(([k, v]) => `• ${k}: ${v}`).join("\n")}\n\n${
    currentCopy.body
  }\n\n${currentCopy.cta} ${LINK}\n\n${tags.join(" ")}`;

  const activeContent = postsByChannel[tab] ?? fallbackBodyText;

  const toggleChannel = (id: ChannelId) => {
    setSel((prev) => {
      const next = prev.includes(id)
        ? prev.filter((x) => x !== id)
        : [...prev, id];
      if (next.length > 0 && !next.includes(tab)) {
        setTab(next[0]);
      }
      return next;
    });
  };

  const generate = async () => {
    if (sel.length === 0 || !eventId) return;
    setGenerating(true);
    setToast("");
    setErrorMsg("");

    try {
      const data = await gqlRequest<GenerateEventPostsData>(
        `
        mutation GenerateEventPosts($input: GeneratePostInput!) {
          generateEventPosts(input: $input) {
            posts {
              channel
              content
            }
            retrievedSources
          }
        }
        `,
        {
          input: {
            eventId,
            channels: sel,
            persona,
            lang,
            directives,
            tags,
          },
        }
      );

      const nextPosts: Partial<Record<ChannelId, string>> = {};
      for (const item of data.generateEventPosts.posts) {
        nextPosts[item.channel] = item.content;
      }

      setPostsByChannel(nextPosts);
      setRetrievedSources(data.generateEventPosts.retrievedSources ?? []);
      setGenerated(true);
      if (!sel.includes(tab)) {
        setTab(sel[0]);
      }
      setToast("Generated grounded posts from ISI/UTM charter & event data.");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to generate posts."
      );
    } finally {
      setGenerating(false);
    }
  };

  const addTag = () => {
    const raw = window.prompt("New hashtag");
    if (!raw) return;
    const cleaned = raw.trim().replace(/\s+/g, "");
    if (!cleaned) return;
    const formatted = cleaned.startsWith("#") ? cleaned : `#${cleaned}`;
    setTags((prev) => (prev.includes(formatted) ? prev : [...prev, formatted]));
  };

  const copyBody = async () => {
    try {
      await navigator.clipboard.writeText(activeContent);
      setToast("Post body copied to clipboard.");
    } catch {
      setToast("Clipboard not available in this browser.");
    }
  };

  const dispatch = async () => {
    if (!eventId || !activeContent) return;
    setPublishing(true);
    setToast("");
    setErrorMsg("");

    try {
      await gqlRequest(
        `
        mutation CreateUniversityPost($input: CreateUniversityPostInput!) {
          createUniversityPost(input: $input) {
            id
            isPublished
            publishedAt
          }
        }
        `,
        {
          input: {
            eventId,
            prompt: `[${tab.toUpperCase()} | ${lang} | ${persona}] ${directives}`,
            content: activeContent,
            isPublished: true,
          },
        }
      );

      const channelLabel = channels.find((x) => x.id === tab)?.t ?? tab;
      setToast(`Saved & published ${channelLabel} post to ISI EventHub.`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to publish post."
      );
    } finally {
      setPublishing(false);
    }
  };

  const activeTabs = channels.filter((x) => sel.includes(x.id));
  const activeChannelMeta = channels.find((x) => x.id === tab);

  return (
    <div className="rg">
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
          <b>{displayName}</b>
          <span>{displayEmail}</span>
        </div>
      </header>

      <div className="shell">
        <aside className="side">
          <div className="ay">
            2026-2027 <span>Active Session</span>
          </div>
          <button type="button" className="nav" onClick={onNavigateSubmit}>
            <PlusCircle size={13} /> Submit Event Request
          </button>
          <button type="button" className="nav" onClick={onNavigateMyEvents}>
            <ListChecks size={13} /> My Event Proposals
          </button>
          <button type="button" className="nav on">
            <Megaphone size={13} /> Post Generator <em>AI</em>
          </button>
          <div className="side-foot">
            {onLogout && (
              <button
                type="button"
                className="nav"
                style={{ padding: "4px 0", marginTop: 4 }}
                onClick={onLogout}
              >
                <LogOut size={12} /> Logout
              </button>
            )}
          </div>
        </aside>

        <main className="main">
          <div className="hd">
            <div>
              <h1>AI University Post &amp; Social Dispatcher</h1>
              <p style={{ paddingBottom: "1rem" }}>
                Generate grounded, multi-lingual promotional posts and official
                announcements across LinkedIn, Facebook Campus, Instagram, and
                Discord with real-time vector fact-checking grounded in approved
                campus bylaws.
              </p>
            </div>
          </div>

          <div className="grid">
            {/* LEFT: config */}
            <div>
              <section className="card">
                <div className="ch">
                  <h3>
                    <span className="num">1</span> Event Context &amp; Knowledge
                    Base
                  </h3>
                  <span className="pillb">Grounded</span>
                </div>
                <div className="lbl">
                  <span>Anchor Academic Event Dossier</span>
                </div>
                <div className="sel">
                  <select
                    value={eventId}
                    onChange={(e) => {
                      setEventId(e.target.value);
                      setGenerated(false);
                      setPostsByChannel({});
                    }}
                  >
                    {eventList.map((ev) => (
                      <option key={ev.id} value={ev.id}>
                        {ev.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={14} />
                </div>
                <div className="dossier mono">{currentEvent.dossier}</div>
                <div className="tags">
                  <span className="tg">
                    <CheckCircle2 size={10} /> Approved Event Dossier
                  </span>
                  {currentEvent.eventType && (
                    <span className="tg">
                      <CheckCircle2 size={10} /> {currentEvent.eventType}
                    </span>
                  )}
                </div>
                <div className="lbl">
                  <span>Vector Corpus Grounding Scope</span>
                </div>
                <div className="vec">
                  {grounding.map(([name, count]) => (
                    <label className="vrow" key={name}>
                      <div>
                        <input type="checkbox" defaultChecked disabled /> {name}
                      </div>
                      <em>{count} chunks</em>
                    </label>
                  ))}
                </div>
              </section>

              <section className="card">
                <div className="ch">
                  <h3>
                    <span className="num">2</span> Channels &amp; Editorial Tone
                  </h3>
                </div>
                <div className="lbl">
                  <span>Target Output Dispatch Channels</span>
                </div>
                <div className="chs">
                  {channels.map(({ id, t, s, Icon }) => (
                    <button
                      type="button"
                      key={id}
                      className={`chn ${sel.includes(id) ? "on" : ""}`}
                      onClick={() => toggleChannel(id)}
                    >
                      <Icon size={16} />
                      <span>
                        <b>{t}</b>
                        <small>{s}</small>
                      </span>
                    </button>
                  ))}
                </div>
                <div className="two">
                  <div>
                    <div className="lbl">
                      <span>Editorial Persona</span>
                    </div>
                    <div className="sel">
                      <select
                        value={persona}
                        onChange={(e) => setPersona(e.target.value)}
                      >
                        {personas.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                      <ChevronDown size={14} />
                    </div>
                  </div>
                  <div>
                    <div className="lbl">
                      <span>Language Format</span>
                    </div>
                    <div className="lang">
                      <button
                        type="button"
                        className={lang === "fr" ? "on" : ""}
                        onClick={() => setLang("fr")}
                      >
                        FR<small>(Français)</small>
                      </button>
                      <button
                        type="button"
                        className={lang === "en" ? "on" : ""}
                        onClick={() => setLang("en")}
                      >
                        EN
                      </button>
                      <button
                        type="button"
                        className={lang === "ar" ? "on" : ""}
                        onClick={() => setLang("ar")}
                      >
                        AR
                      </button>
                    </div>
                  </div>
                </div>
              </section>

              <section className="card">
                <div className="ch">
                  <h3>
                    <span className="num">3</span> Campaign Angle &amp;
                    Generation
                  </h3>
                  <span className="pillb soft">RAG Ingestion Active</span>
                </div>
                <div className="lbl">
                  <span>Custom Directives &amp; Highlight Points</span>
                </div>
                <textarea
                  className="ta"
                  value={directives}
                  onChange={(e) => setDirectives(e.target.value)}
                />
                <div className="lbl">
                  <span>Injected Hashtags</span>
                </div>
                <div className="hash">
                  {tags.map((tag) => (
                    <span
                      key={tag}
                      title="Click to remove"
                      onClick={() =>
                        setTags((prev) => prev.filter((item) => item !== tag))
                      }
                    >
                      {tag}
                    </span>
                  ))}
                  <button type="button" onClick={addTag}>
                    <Plus size={11} /> Add tag
                  </button>
                </div>
                <button
                  type="button"
                  className="gen"
                  onClick={generate}
                  disabled={generating || sel.length === 0}
                >
                  {generating ? (
                    <Loader2 size={15} className="spin" />
                  ) : (
                    <Sparkles size={15} />
                  )}
                  {generating
                    ? "Retrieving vectors & generating…"
                    : "Generate Multi-Channel Posts with RAG"}
                </button>
              </section>
            </div>

            {/* RIGHT: preview */}
            <div>
              <div className="card">
                <div className="tabs">
                  {activeTabs.map(({ id, t, Icon }) => (
                    <button
                      type="button"
                      key={id}
                      className={tab === id ? "on" : ""}
                      onClick={() => setTab(id)}
                    >
                      <Icon size={12} /> {t}
                    </button>
                  ))}
                  {activeTabs.length === 0 && (
                    <button type="button" className="on">
                      No channel selected
                    </button>
                  )}
                </div>

                {toast && <div className="toast">{toast}</div>}

                {errorMsg && (
                  <div
                    className="toast"
                    style={{
                      background: "#fef2f2",
                      color: "#b91c1c",
                      borderColor: "#fecaca",
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                    }}
                  >
                    <AlertCircle size={14} /> {errorMsg}
                  </div>
                )}

                {activeTabs.length > 0 && generated && (
                  <>
                    <div className="post" dir={dir}>
                      <div className="ph">
                        <img
                          src={isiLogo}
                          alt="Institut Supérieur d'Informatique"
                        />
                        <div>
                          <b>Institut Supérieur d&apos;Informatique (ISI)</b>
                          <small>
                            Université de Tunis El Manar •{" "}
                            {activeChannelMeta?.t ?? tab}
                          </small>
                          <small>
                            Just now • <Globe size={9} />
                          </small>
                        </div>
                        <span className="fc">
                          <Check size={10} /> RAG Grounded
                        </span>
                      </div>

                      <div
                        className="pb"
                        style={{ whiteSpace: "pre-line", lineHeight: 1.55 }}
                      >
                        {activeContent}
                      </div>

                      <div className="react">
                        <span>
                          <ThumbsUp size={12} /> Like
                        </span>
                        <span>
                          <MessageSquare size={12} /> Comment
                        </span>
                        <span>
                          <Repeat2 size={12} /> Repost
                        </span>
                        <span>
                          <Send size={12} /> Send
                        </span>
                      </div>
                    </div>

                    <div className="pf">
                      <span>
                        {activeContent.length.toLocaleString()} characters •{" "}
                        {Math.max(10, Math.round(activeContent.length / 13))}s
                        read time
                      </span>
                    </div>

                    <div className="acts">
                      <button type="button" onClick={copyBody}>
                        <Copy size={12} /> Copy Post Body
                      </button>
                      <button
                        type="button"
                        onClick={generate}
                        disabled={generating}
                      >
                        <Wand2 size={12} /> Regenerate
                      </button>
                      <button
                        type="button"
                        className="go"
                        onClick={dispatch}
                        disabled={publishing}
                      >
                        {publishing ? (
                          <Loader2 size={12} className="spin" />
                        ) : (
                          <Send size={12} />
                        )}
                        {publishing
                          ? "Publishing…"
                          : `Publish ${activeChannelMeta?.t ?? tab} Post`}
                      </button>
                    </div>

                    <div className="faith">
                      <CheckCircle2 size={18} />
                      <div>
                        <b>RAG Context Grounded</b>
                        <p>
                          {retrievedSources.length > 0
                            ? `Verified against vector sources: ${retrievedSources.join(", ")}.`
                            : "Generated strictly from approved EventRequest fields and ISI/UTM editorial charter."}
                        </p>
                      </div>
                      <em>
                        AUDIT-
                        <br />
                        OK
                      </em>
                    </div>
                  </>
                )}

                {activeTabs.length > 0 && !generated && (
                  <div className="alt">
                    Select an event and click “Generate Multi-Channel Posts with
                    RAG” to generate posts for{" "}
                    {activeTabs.map((t) => t.t).join(", ")}.
                  </div>
                )}
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}