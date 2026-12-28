import { useMemo, useState } from "react";
import { useTranslation } from "../../i18n/useTranslation";

export interface CustomManagerProfile {
  seed: number;
  formation: string;
  mainStyle: string;
  transition: string;
  tempo: string;
  risk: string;
  squadPolicy: string;
  subBias: string;
  background: string;
  license: string;
  favoriteClub: string;
  dislikedRival: string;
  reputationLock: boolean;
  attributes: Record<string, number>;
  personality: Record<string, number>;
}

interface CustomManagerScreenProps {
  clubName: string;
  onBack: () => void;
  onConfirm: (profile: CustomManagerProfile) => void;
  saving?: boolean;
  saveError?: string | null;
}

type SectionTab = "playStyle" | "attributes" | "ethics";

const COACHING_KEYS = [
  "Attacking",
  "Defending",
  "Fitness",
  "Tactical",
  "Mental",
  "Goalkeeping",
  "Youth",
];

const MANAGEMENT_KEYS = [
  "Motivating",
  "Man Management",
  "Discipline",
  "Negotiating",
  "Adaptability",
];

const CLUB_MEDIA_KEYS = [
  "Working with Youngsters",
  "Judging Ability / Potential",
  "Media Handling",
  "Boardroom Diplomacy",
];

const PERSONALITY_KEYS = [
  "Adaptability",
  "Ambition",
  "Loyalty",
  "Determination",
  "Controversy",
];

const LICENSE_POINTS: Record<string, number> = {
  "National C": 130,
  "National B": 140,
  "National A": 150,
  "Continental B": 160,
  "Continental A": 175,
  "Pro License": 195,
};

const FORMATIONS: Record<string, { label: string; x: number; y: number }[]> = {
  "4-2-3-1": [
    { label: "GK", x: 50, y: 90 },
    { label: "LB", x: 18, y: 72 },
    { label: "CB", x: 38, y: 75 },
    { label: "CB", x: 62, y: 75 },
    { label: "RB", x: 82, y: 72 },
    { label: "CDM", x: 37, y: 56 },
    { label: "CDM", x: 63, y: 56 },
    { label: "LW", x: 18, y: 36 },
    { label: "CAM", x: 50, y: 38 },
    { label: "RW", x: 82, y: 36 },
    { label: "ST", x: 50, y: 16 },
  ],
  "4-3-3": [
    { label: "GK", x: 50, y: 90 },
    { label: "LB", x: 18, y: 72 },
    { label: "CB", x: 38, y: 75 },
    { label: "CB", x: 62, y: 75 },
    { label: "RB", x: 82, y: 72 },
    { label: "CM", x: 30, y: 50 },
    { label: "CDM", x: 50, y: 56 },
    { label: "CM", x: 70, y: 50 },
    { label: "LW", x: 20, y: 22 },
    { label: "ST", x: 50, y: 16 },
    { label: "RW", x: 80, y: 22 },
  ],
  "3-5-2": [
    { label: "GK", x: 50, y: 90 },
    { label: "CB", x: 28, y: 74 },
    { label: "CB", x: 50, y: 76 },
    { label: "CB", x: 72, y: 74 },
    { label: "LWB", x: 14, y: 50 },
    { label: "CM", x: 36, y: 52 },
    { label: "CDM", x: 50, y: 58 },
    { label: "CM", x: 64, y: 52 },
    { label: "RWB", x: 86, y: 50 },
    { label: "ST", x: 38, y: 18 },
    { label: "ST", x: 62, y: 18 },
  ],
  "4-4-2": [
    { label: "GK", x: 50, y: 90 },
    { label: "LB", x: 18, y: 72 },
    { label: "CB", x: 38, y: 75 },
    { label: "CB", x: 62, y: 75 },
    { label: "RB", x: 82, y: 72 },
    { label: "LM", x: 18, y: 46 },
    {label: "CM", x: 39, y: 50 },
    { label: "CM", x: 61, y: 50 },
    {label: "RM", x: 82, y: 46 },
    {label: "ST", x: 38, y: 18 },
    {label: "ST", x: 62, y: 18 },
  ],
};

export function CustomManagerScreen({
  clubName,
  onBack,
  onConfirm,
  saving = false,
  saveError,
}: CustomManagerScreenProps) {
  const t = useTranslation("custom-manager");
  const [activeTab, setActiveTab] = useState<SectionTab>("playStyle");
  const [seed, setSeed] = useState<number>(() => Math.floor(100000 + Math.random() * 900000));

  const [formation, setFormation] = useState<string>("4-2-3-1");
  const [mainStyle, setMainStyle] = useState(t.playStyle.styles[0]);
  const [transition, setTransition] = useState(t.playStyle.transitions[0]);
  const [tempo, setTempo] = useState(t.playStyle.tempos[0]);
  const [risk, setRisk] = useState(t.playStyle.risks[1]);
  const [squadPolicy, setSquadPolicy] = useState(t.playStyle.policies[0]);
  const [subBias, setSubBias] = useState("Proactive (60')");

  const [background, setBackground] = useState(t.attributes.backgrounds[0]);
  const [attributes, setAttributes] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    [...COACHING_KEYS, ...MANAGEMENT_KEYS, ...CLUB_MEDIA_KEYS].forEach(
      (k) => (init[k] = 10)
    );
    return init;
  });

  const [license, setLicense] = useState(t.ethics.licenses[3]);
  const [personality, setPersonality] = useState<Record<string, number>>({
    Adaptability: 11,
    Ambition: 13,
    Loyalty: 10,
    Determination: 13,
    Controversy: 6,
  });
  const [favoriteClub, setFavoriteClub] = useState(clubName);
  const [dislikedRival, setDislikedRival] = useState("Arsenal");
  const [reputationLock, setReputationLock] = useState(false);
  const [exportNotice, setExportNotice] = useState(false);

  const maxPoints = LICENSE_POINTS[license] ?? 160;
  const usedPoints = Object.values(attributes).reduce((a, b) => a + b, 0);
  const remainingPoints = maxPoints - usedPoints;

  const handleBackgroundChange = (bg: string) => {
    setBackground(bg);
    const next: Record<string, number> = {};
    const all = [...COACHING_KEYS, ...MANAGEMENT_KEYS, ...CLUB_MEDIA_KEYS];
    all.forEach((k) => (next[k] = 8));
    if (bg.includes("Star") || bg.includes("Bintang")) {
      next["Attacking"] = 13;
      next["Motivating"] = 13;
      next["Media Handling"] = 12;
    } else if (bg.includes("Lower") || bg.includes("Bawah")) {
      next["Fitness"] = 12;
      next["Discipline"] = 13;
      next["Man Management"] = 12;
    } else if (bg.includes("Analyst") || bg.includes("Analis")) {
      next["Tactical"] = 14;
      next["Judging Ability / Potential"] = 14;
    }
    setAttributes(next);
  };

  const updateAttr = (key: string, nextVal: number) => {
    const clamped = Math.max(1, Math.min(20, nextVal));
    const diff = clamped - attributes[key];
    if (diff > remainingPoints) return;
    setAttributes((prev) => ({ ...prev, [key]: clamped }));
  };

  const applyPreset = (
    mode: "balance" | "coaching" | "youth" | "people" | "media" | "reset"
  ) => {
    const next: Record<string, number> = {};
    const all = [...COACHING_KEYS, ...MANAGEMENT_KEYS, ...CLUB_MEDIA_KEYS];
    all.forEach((k) => {
      if (mode === "reset") next[k] = 8;
      else if (mode === "balance") next[k] = 10;
      else if (mode === "coaching") next[k] = COACHING_KEYS.includes(k) ? 13 : 7;
      else if (mode === "people") next[k] = MANAGEMENT_KEYS.includes(k) ? 14 : 8;
      else if (mode === "media") next[k] = CLUB_MEDIA_KEYS.includes(k) ? 15 : 8;
      else next[k] = k === "Youth" || k === "Working with Youngsters" ? 16 : 9;
    });
    setAttributes(next);
  };

  const avgCoaching = useMemo(() => {
    const sum = COACHING_KEYS.reduce((s, k) => s + attributes[k], 0);
    return Math.round((sum / (COACHING_KEYS.length * 20)) * 100);
  }, [attributes]);

  const avgPeople = useMemo(() => {
    const sum = MANAGEMENT_KEYS.reduce((s, k) => s + attributes[k], 0);
    return Math.round((sum / (MANAGEMENT_KEYS.length * 20)) * 100);
  }, [attributes]);

  const avgMedia = useMemo(() => {
    const sum = CLUB_MEDIA_KEYS.reduce((s, k) => s + attributes[k], 0);
    return Math.round((sum / (CLUB_MEDIA_KEYS.length * 20)) * 100);
  }, [attributes]);

  const pressingFit = useMemo(() => {
    const styleBonus = mainStyle === "Gegenpress" ? 12 : mainStyle === "Low Block" ? -8 : 4;
    return Math.min(98, Math.max(45, 70 + styleBonus + Math.round((attributes["Fitness"] - 8) * 1.5)));
  }, [mainStyle, attributes]);

  const tempoFit = useMemo(() => {
    const tempoBonus = tempo === "High" || tempo === "Tinggi" ? 10 : 4;
    return Math.min(98, Math.max(45, 72 + tempoBonus + Math.round((attributes["Tactical"] - 8) * 1.5)));
  }, [tempo, attributes]);

  const youthFit = useMemo(() => {
    const policyBonus = squadPolicy.includes("Youth") || squadPolicy.includes("Akademi") ? 12 : 2;
    return Math.min(98, Math.max(45, 68 + policyBonus + Math.round((attributes["Youth"] - 8) * 1.5)));
  }, [squadPolicy, attributes]);

  const squadFit = useMemo(
    () => Math.round((pressingFit + tempoFit + youthFit) / 3),
    [pressingFit, tempoFit, youthFit]
  );

  const recommendedStaff = useMemo(() => {
    if (attributes["Fitness"] < 10) return "Fitness Coach";
    if (attributes["Tactical"] < 11) return "Data Analyst";
    if (attributes["Youth"] < 11) return "Head of Youth Development";
    return "Set-Piece Specialist";
  }, [attributes]);

  const reputationStars = useMemo(() => {
    if (background.includes("Star") || background.includes("Bintang")) return "★★★★☆";
    if (background.includes("Lower") || background.includes("Bawah")) return "★★★☆☆";
    if (background.includes("Analyst") || background.includes("Analis")) return "★★☆☆☆";
    return "★☆☆☆☆";
  }, [background]);

  const handleExportJson = () => {
    const payload: CustomManagerProfile = {
      seed,
      formation,
      mainStyle,
      transition,
      tempo,
      risk,
      squadPolicy,
      subBias,
      background,
      license,
      favoriteClub,
      dislikedRival,
      reputationLock,
      attributes,
      personality,
    };
    navigator.clipboard?.writeText(JSON.stringify(payload, null, 2));
    setExportNotice(true);
    window.setTimeout(() => setExportNotice(false), 1800);
  };

  const renderAttrGroup = (title: string, keys: string[]) => (
    <div className="rounded-menu border border-hairline bg-surface p-4">
      <h3 className="mb-3 text-xs font-bold text-accent-bright">{title}</h3>
      <div className="flex flex-col gap-2">
        {keys.map((key) => (
          <div key={key} className="flex items-center justify-between gap-2 text-xs">
            <span className="truncate text-ink">{key}</span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => updateAttr(key, attributes[key] - 1)}
                className="h-6 w-6 cursor-pointer rounded border border-hairline bg-elevated font-bold text-ink hover:border-accent"
              >
                -
              </button>
              <span className="tabular w-6 text-center font-bold text-accent-bright">
                {attributes[key]}
              </span>
              <button
                type="button"
                onClick={() => updateAttr(key, attributes[key] + 1)}
                className="h-6 w-6 cursor-pointer rounded border border-hairline bg-elevated font-bold text-ink hover:border-accent"
              >
                +
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-canvas text-ink">
      {/* 3-Pane Split Workspace */}
      <div className="grid flex-1 grid-cols-1 overflow-hidden lg:grid-cols-[370px_1fr_340px]">
        {/* Left Rail: Stepper & Club Context */}
        <aside className="flex flex-col justify-between border-b border-hairline bg-surface p-4 lg:border-r lg:border-b-0">
          <div className="flex flex-col gap-4">
            <div className="border-b border-hairline pb-3">
              <span className="text-[10px] font-bold tracking-widest text-accent-bright">
                {t.eyebrow}
              </span>
              <h1 className="text-base font-extrabold text-ink">{t.title}</h1>
              <span className="text-xs text-ink-muted">{clubName}</span>
            </div>

            <nav className="flex flex-wrap gap-1.5 lg:flex-col">
              {(
                [
                  { key: "playStyle", num: "01", label: t.tabs.playStyle },
                  { key: "attributes", num: "02", label: t.tabs.attributes },
                  { key: "ethics", num: "03", label: t.tabs.ethics },
                ] as const
              ).map((tab) => {
                const active = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveTab(tab.key)}
                    className={`flex cursor-pointer items-center gap-2.5 rounded-menu border px-3 py-2 text-left text-xs font-semibold transition ${
                      active
                        ? "border-accent bg-accent text-canvas"
                        : "border-transparent text-ink-muted hover:border-hairline hover:bg-elevated hover:text-ink"
                    }`}
                  >
                    <span className="mono text-[10px] opacity-80">{tab.num}</span>
                    <span className="truncate">{tab.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </aside>

        {/* Center Workspace */}
        <main className="overflow-y-auto p-5">
          {activeTab === "playStyle" && (
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_260px]">
              <div className="flex flex-col gap-4">
                <div className="rounded-menu border border-hairline bg-surface p-4">
                  <label className="mb-2.5 block text-xs font-bold text-accent-bright">
                    {t.playStyle.mainStyle}
                  </label>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {t.playStyle.styles.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setMainStyle(s)}
                        className={`cursor-pointer rounded-menu border px-3 py-2.5 text-xs font-semibold transition ${
                          mainStyle === s
                            ? "border-accent-bright bg-elevated text-accent-bright ring-1 ring-accent-bright"
                            : "border-hairline bg-elevated text-ink-muted hover:border-accent hover:text-ink"
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-menu border border-hairline bg-surface p-4">
                    <label className="mb-2 block text-xs font-bold text-accent-bright">
                      {t.playStyle.transition}
                    </label>
                    <select
                      value={transition}
                      onChange={(e) => setTransition(e.target.value)}
                      className="w-full cursor-pointer rounded-menu border border-hairline bg-elevated px-3 py-2 text-xs font-semibold text-ink focus:border-accent focus:outline-none"
                    >
                      {t.playStyle.transitions.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="rounded-menu border border-hairline bg-surface p-4">
                    <label className="mb-2 block text-xs font-bold text-accent-bright">
                      {t.playStyle.tempo}
                    </label>
                    <select
                      value={tempo}
                      onChange={(e) => setTempo(e.target.value)}
                      className="w-full cursor-pointer rounded-menu border border-hairline bg-elevated px-3 py-2 text-xs font-semibold text-ink focus:border-accent focus:outline-none"
                    >
                      {t.playStyle.tempos.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="rounded-menu border border-hairline bg-surface p-4">
                    <label className="mb-2 block text-xs font-bold text-accent-bright">
                      {t.playStyle.risk}
                    </label>
                    <select
                      value={risk}
                      onChange={(e) => setRisk(e.target.value)}
                      className="w-full cursor-pointer rounded-menu border border-hairline bg-elevated px-3 py-2 text-xs font-semibold text-ink focus:border-accent focus:outline-none"
                    >
                      {t.playStyle.risks.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="rounded-menu border border-hairline bg-surface p-4">
                    <label className="mb-2 block text-xs font-bold text-accent-bright">
                      {t.playStyle.squadPolicy}
                    </label>
                    <select
                      value={squadPolicy}
                      onChange={(e) => setSquadPolicy(e.target.value)}
                      className="w-full cursor-pointer rounded-menu border border-hairline bg-elevated px-3 py-2 text-xs font-semibold text-ink focus:border-accent focus:outline-none"
                    >
                      {t.playStyle.policies.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="rounded-menu border border-hairline bg-surface p-4">
                  <label className="mb-2 block text-xs font-bold text-accent-bright">
                    Touchline Substitution Bias
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {["Proactive (60')", "Balanced (70')", "Reactive (80')"].map(
                      (opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setSubBias(opt)}
                          className={`cursor-pointer rounded-menu border px-3 py-1.5 text-xs font-semibold ${
                            subBias === opt
                              ? "border-accent bg-accent text-canvas"
                              : "border-hairline bg-elevated text-ink-muted hover:border-accent"
                          }`}
                        >
                          {opt}
                        </button>
                      )
                    )}
                  </div>
                </div>
              </div>

              {/* 2D Tactical Mini-Pitch */}
              <div className="flex flex-col gap-3 rounded-menu border border-hairline bg-surface p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-accent-bright">
                    2D Tactical Pitch
                  </span>
                  <select
                    value={formation}
                    onChange={(e) => setFormation(e.target.value)}
                    aria-label="Formation"
                    className="cursor-pointer rounded-menu border border-hairline bg-elevated px-2.5 py-1 text-xs font-bold text-ink focus:border-accent focus:outline-none"
                  >
                    {Object.keys(FORMATIONS).map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="relative flex h-72 w-full flex-col justify-between overflow-hidden rounded-menu border border-hairline bg-elevated p-3">
                  <div className="mx-auto h-8 w-24 border border-t-0 border-hairline" />
                  <div className="border-t border-dashed border-hairline" />
                  <div className="mx-auto h-10 w-10 rounded-full border border-hairline" />
                  <div className="mx-auto h-8 w-24 border border-b-0 border-hairline" />

                  {(FORMATIONS[formation] ?? FORMATIONS["4-2-3-1"]).map(
                    (node, idx) => (
                      <div
                        key={`${formation}-${idx}`}
                        style={{ left: `${node.x}%`, top: `${node.y}%` }}
                        className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center"
                      >
                        <span className="flex h-6 w-6 items-center justify-center rounded-full border border-accent-bright bg-accent text-[9px] font-extrabold text-canvas">
                          {node.label}
                        </span>
                      </div>
                    )
                  )}
                </div>

                <div className="rounded-menu border border-hairline bg-elevated p-3 text-[11px]">
                  <span className="block text-ink-muted">
                    {formation} · {mainStyle}
                  </span>
                  <span className="tabular text-sm font-extrabold text-accent-bright">
                    {squadFit}% Match
                  </span>
                </div>
              </div>
            </div>
          )}

          {activeTab === "attributes" && (
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-menu border border-hairline bg-surface p-4">
                <div className="flex-1">
                  <label className="mb-1.5 block text-xs font-bold text-accent-bright">
                    {t.attributes.background}
                  </label>
                  <select
                    value={background}
                    onChange={(e) => handleBackgroundChange(e.target.value)}
                    className="w-full max-w-xs cursor-pointer rounded-menu border border-hairline bg-elevated px-3 py-2 text-xs font-semibold text-ink focus:border-accent focus:outline-none"
                  >
                    {t.attributes.backgrounds.map((bg) => (
                      <option key={bg} value={bg}>
                        {bg}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="tabular mr-2 rounded-menu border border-hairline bg-elevated px-3 py-1.5 text-xs font-bold text-accent-bright">
                    {t.attributes.pointsRemaining}: {remainingPoints}/{maxPoints}
                  </span>
                  <button
                    type="button"
                    onClick={() => applyPreset("balance")}
                    className="cursor-pointer rounded-menu border border-hairline bg-elevated px-2.5 py-1.5 text-[11px] font-semibold text-ink hover:border-accent"
                  >
                    Auto-Balance
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPreset("coaching")}
                    className="cursor-pointer rounded-menu border border-hairline bg-elevated px-2.5 py-1.5 text-[11px] font-semibold text-ink hover:border-accent"
                  >
                    Focus Coaching
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPreset("youth")}
                    className="cursor-pointer rounded-menu border border-hairline bg-elevated px-2.5 py-1.5 text-[11px] font-semibold text-ink hover:border-accent"
                  >
                    Focus Youth
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPreset("people")}
                    className="cursor-pointer rounded-menu border border-hairline bg-elevated px-2.5 py-1.5 text-[11px] font-semibold text-ink hover:border-accent"
                  >
                    Focus People
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPreset("media")}
                    className="cursor-pointer rounded-menu border border-hairline bg-elevated px-2.5 py-1.5 text-[11px] font-semibold text-ink hover:border-accent"
                  >
                    Focus Media
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPreset("reset")}
                    className="cursor-pointer rounded-menu border border-hairline bg-elevated px-2.5 py-1.5 text-[11px] font-semibold text-ink-muted hover:border-accent"
                  >
                    Reset
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
                {renderAttrGroup(t.attributes.coaching, COACHING_KEYS)}
                {renderAttrGroup(t.attributes.management, MANAGEMENT_KEYS)}
                {renderAttrGroup(t.attributes.clubMedia, CLUB_MEDIA_KEYS)}
              </div>
            </div>
          )}

          {activeTab === "ethics" && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-menu border border-hairline bg-surface p-4">
                <label className="mb-2 block text-xs font-bold text-accent-bright">
                  {t.ethics.license}
                </label>
                <select
                  value={license}
                  onChange={(e) => setLicense(e.target.value)}
                  className="mb-3 w-full cursor-pointer rounded-menu border border-hairline bg-elevated px-3 py-2 text-xs font-semibold text-ink focus:border-accent focus:outline-none"
                >
                  {t.ethics.licenses.map((lic) => (
                    <option key={lic} value={lic}>
                      {lic}
                    </option>
                  ))}
                </select>
                <div className="rounded-menu border border-hairline bg-elevated p-3 text-[11px] text-ink-muted">
                  <span className="block font-bold text-ink">License Impact</span>
                  <span>
                    Affects initial wage cap, board trust, and job interview
                    eligibility.
                  </span>
                </div>
              </div>

              <div className="rounded-menu border border-hairline bg-surface p-4">
                <h3 className="mb-3 text-xs font-bold text-accent-bright">
                  {t.ethics.personality}
                </h3>
                <div className="flex flex-col gap-2.5">
                  {PERSONALITY_KEYS.map((key) => (
                    <div key={key} className="flex items-center justify-between gap-3 text-xs">
                      <span className="text-ink">{key}</span>
                      <div className="flex items-center gap-2">
                        <input
                          type="range"
                          min={1}
                          max={20}
                          value={personality[key]}
                          onChange={(e) =>
                            setPersonality((prev) => ({
                              ...prev,
                              [key]: Number(e.target.value),
                            }))
                          }
                          className="w-24 cursor-pointer accent-accent"
                        />
                        <span className="tabular w-6 text-right font-bold text-accent-bright">
                          {personality[key]}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-menu border border-hairline bg-surface p-4 md:col-span-2">
                <h3 className="mb-3 text-xs font-bold text-accent-bright">
                  {t.ethics.rivalry}
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] text-ink-muted">
                      {t.ethics.favoriteClub}
                    </label>
                    <input
                      type="text"
                      value={favoriteClub}
                      onChange={(e) => setFavoriteClub(e.target.value)}
                      className="w-full rounded-menu border border-hairline bg-elevated px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-ink-muted">
                      {t.ethics.dislikedRival}
                    </label>
                    <input
                      type="text"
                      value={dislikedRival}
                      onChange={(e) => setDislikedRival(e.target.value)}
                      className="w-full rounded-menu border border-hairline bg-elevated px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none"
                    />
                  </div>
                </div>

                <label className="mt-3 flex cursor-pointer items-center gap-2.5 text-xs text-ink">
                  <input
                    type="checkbox"
                    checked={reputationLock}
                    onChange={(e) => setReputationLock(e.target.checked)}
                    className="h-4 w-4 cursor-pointer accent-accent"
                  />
                  <span>{t.ethics.reputationLock}</span>
                </label>
              </div>
            </div>
          )}
        </main>

        {/* Right Live Dossier */}
        <aside className="hidden flex-col gap-3.5 overflow-y-auto border-l border-hairline bg-surface p-4 lg:flex">
          {/* Portrait / Crest Header + Reputation Badge */}
          <div className="flex items-center gap-3 border-b border-hairline pb-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-menu border border-hairline bg-elevated text-sm font-extrabold text-accent-bright">
              MGR
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold tracking-widest text-accent-bright">
                  LIVE DOSSIER
                </span>
                <span className="rounded border border-hairline bg-elevated px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                  {reputationStars}
                </span>
              </div>
              <h2 className="truncate text-sm font-extrabold text-ink">
                {clubName}
              </h2>
              <span className="block truncate text-[11px] text-ink-muted">
                {license} · {background}
              </span>
            </div>
          </div>

          {/* 3-Part Squad Fit */}
          <div className="flex flex-col gap-2 rounded-menu border border-hairline bg-elevated p-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-ink">Squad Fit</span>
              <span className="tabular font-extrabold text-accent-bright">
                {squadFit}%
              </span>
            </div>
            {[
              { label: "Pressing", val: pressingFit },
              { label: "Tempo", val: tempoFit },
              { label: "Youth", val: youthFit },
            ].map((m) => (
              <div key={m.label}>
                <div className="mb-0.5 flex justify-between text-[10px]">
                  <span className="text-ink-muted">{m.label}</span>
                  <span className="tabular font-semibold text-ink">{m.val}%</span>
                </div>
                <div className="h-1 w-full overflow-hidden rounded-full bg-surface">
                  <div
                    className="h-full bg-accent"
                    style={{ width: `${m.val}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* SVG Pentagon Radar Chart */}
          <div className="flex flex-col items-center gap-2 rounded-menu border border-hairline bg-elevated p-3 text-xs">
            <div className="flex w-full items-center justify-between">
              <span className="font-bold text-ink">Manager Radar</span>
              <span className="text-[10px] text-ink-muted">vs League Avg</span>
            </div>
            {(() => {
              const tacticalVal = Math.min(
                100,
                Math.round((attributes["Tactical"] / 20) * 80 + (tempo === "High" || tempo === "Tinggi" ? 15 : 8))
              );
              const ambitionVal = Math.min(
                100,
                Math.round((personality["Ambition"] / 20) * 75 + (license.includes("Pro") ? 25 : license.includes("Continental") ? 15 : 5))
              );
              const amplify = (v: number) => Math.min(100, Math.max(15, (v - 25) * 1.6));
              const axes = [
                { label: "Coaching", val: amplify(avgCoaching) },
                { label: "Tactical", val: tacticalVal },
                { label: "People", val: amplify(avgPeople) },
                { label: "Ambition", val: ambitionVal },
                { label: "Media", val: amplify(avgMedia) },
              ];
              const cx = 85;
              const cy = 72;
              const r = 46;
              const pt = (idx: number, scale: number) => {
                const angle = (-Math.PI / 2) + (idx * 2 * Math.PI) / 5;
                return `${(cx + r * scale * Math.cos(angle)).toFixed(1)},${(
                  cy +
                  r * scale * Math.sin(angle)
                ).toFixed(1)}`;
              };
              const outerPts = axes.map((_, i) => pt(i, 1)).join(" ");
              const midPts = axes.map((_, i) => pt(i, 0.55)).join(" ");
              const dataPts = axes.map((a, i) => pt(i, Math.max(0.15, a.val / 100))).join(" ");
              return (
                <svg viewBox="0 0 170 144" className="h-32 w-44" aria-hidden="true">
                  <polygon points={outerPts} fill="none" stroke="#2b3441" strokeWidth="1" />
                  <polygon points={midPts} fill="none" stroke="#2b3441" strokeDasharray="3 3" strokeWidth="1" />
                  <polygon
                    points={dataPts}
                    fill="color-mix(in srgb, var(--accent-primary) 28%, transparent)"
                    stroke="var(--accent-bright)"
                    strokeWidth="1.5"
                  />
                  {axes.map((a, i) => {
                    const angle = (-Math.PI / 2) + (i * 2 * Math.PI) / 5;
                    const lx = cx + (r + 14) * Math.cos(angle);
                    const ly = cy + (r + 12) * Math.sin(angle);
                    return (
                      <text
                        key={a.label}
                        x={lx}
                        y={ly}
                        textAnchor="middle"
                        fill="#8b96a5"
                        fontSize="7.5"
                      >
                        {a.label}
                      </text>
                    );
                  })}
                </svg>
              );
            })()}
          </div>

          {/* Board & Risk Pill */}
          <div className="flex flex-col gap-2 rounded-menu border border-hairline bg-elevated p-3 text-[11px]">
            <div className="flex items-center justify-between">
              <span className="font-bold text-ink">Board &amp; Job Security</span>
              <span
                className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                  license.includes("National")
                    ? "bg-amber-500/20 text-amber-300"
                    : "bg-accent/20 text-accent-bright"
                }`}
              >
                {license.includes("National") ? "Medium Risk" : "Stable"}
              </span>
            </div>
            <span className="text-ink-muted">
              {formation} · {mainStyle} · {squadPolicy}
            </span>
          </div>

          {/* Staff Synergy */}
          <div className="rounded-menu border border-hairline bg-elevated p-3 text-[11px]">
            <span className="block font-bold text-ink">Staff Synergy</span>
            <span className="text-ink-muted">
              Recommended Day-1 Hire: {recommendedStaff}
            </span>
          </div>
        </aside>
      </div>

      {/* Bottom Action Bar */}
      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline bg-surface px-6 py-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            className="cursor-pointer rounded-menu border border-hairline bg-elevated px-5 py-2.5 text-sm font-semibold text-ink transition hover:border-accent"
          >
            ‹ {t.back}
          </button>
        </div>

        <div className="flex items-center gap-3">
          {saveError && (
            <p className="max-w-sm text-xs text-red-300" role="alert">
              {saveError}
            </p>
          )}
          <button
            type="button"
            disabled={saving}
            onClick={() =>
              onConfirm({
                seed,
                formation,
                mainStyle,
                transition,
                tempo,
                risk,
                squadPolicy,
                subBias,
                background,
                license,
                favoriteClub,
                dislikedRival,
                reputationLock,
                attributes,
                personality,
              })
            }
            className="cursor-pointer rounded-menu border border-accent bg-accent px-7 py-2.5 text-sm font-bold text-canvas transition hover:border-accent-bright hover:bg-accent-bright disabled:cursor-wait disabled:opacity-60"
          >
            {saving ? "Creating save…" : t.confirm}
          </button>
        </div>
      </footer>
    </div>
  );
}
