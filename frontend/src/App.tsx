import { useState } from "react";
import YAML from "yaml";
import {
  Activity,
  LayoutDashboard,
  GitCompareArrows,
  BrainCircuit,
  Network,
  ShieldCheck,
  Settings,
  Bell,
  Upload,
  FileJson,
  ArrowUpRight,
  ChevronDown,
  CircleHelp,
  Sun,
  Moon,
  Menu,
  X,
} from "lucide-react";
import "./App.css";
import { runImpactAnalysis } from "./services/api";
import IntroSplash from "./components/IntroSplash";
import { flushSync } from "react-dom";
import ApiRadar from "./components/ApiRadar";
import ReleaseVerdict from "./components/ReleaseVerdict";


// Converts one change from the backend into a row for the table.
function describeChange(change: any) {
  let oldValue = change.from ?? "";
  let newValue = change.to ?? "";

  if (change.type.endsWith("_removed")) {
    oldValue = change.field;
    newValue = "Removed";
  } else if (change.type.endsWith("_added")) {
    oldValue = "Not available";
    newValue = change.field;
  } else if (change.type === "possible_rename") {
    oldValue = change.field;
    newValue = change.to;
  }

  return {
    field: change.field,
    oldValue,
    newValue,
    changeType: change.severity === "breaking" ? "Breaking" : "Non-breaking",
  };
}

function App() {
  const [activePage, setActivePage] = useState("Overview");
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [breakingAlerts, setBreakingAlerts] = useState(true);
  const [comparisonAlerts, setComparisonAlerts] = useState(true);
  const [weeklySummary, setWeeklySummary] = useState(false);
  const [workspaceName, setWorkspaceName] = useState("API DriftWatch");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(true);

  const [oldFile, setOldFile] = useState<File | null>(null);
  const [newFile, setNewFile] = useState<File | null>(null);
  const [oldError, setOldError] = useState("");
  const [newError, setNewError] = useState("");
  const [isComparing, setIsComparing] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [selectedChange, setSelectedChange] = useState("");
  const [apiResult, setApiResult] = useState<any>(null);
  const [apiError, setApiError] = useState("");
  const [depsFile, setDepsFile] = useState<File | null>(null);
  const [depsError, setDepsError] = useState("");
  const [showNotifications, setShowNotifications] = useState(false);
  const [showIntro, setShowIntro] = useState(true);
    const [revertedIdx, setRevertedIdx] = useState<number[]>([]);

  const validateFile = async (file: File): Promise<string> => {
    const allowedExtensions = [".json", ".yaml", ".yml"];

    const extension = file.name
      .slice(file.name.lastIndexOf("."))
      .toLowerCase();

    if (!allowedExtensions.includes(extension)) {
      return "Only JSON and YAML files are allowed.";
    }

    if (file.size === 0) {
      return "File is empty.";
    }

    try {
      const content = await file.text();

      if (extension === ".json") {
        JSON.parse(content);
      } else {
        const parsed = YAML.parse(content);

        if (parsed === null || parsed === undefined) {
          return "YAML file is empty.";
        }
      }
    } catch {
      return extension === ".json"
        ? "Invalid JSON file."
        : "Invalid YAML file.";
    }

    return "";
  };
 
    const toggleTheme = (e: React.MouseEvent) => {
    const update = () => setDarkMode((d) => !d);

    // Browsers without View Transitions just switch instantly.
    if (!(document as any).startViewTransition) {
      update();
      return;
    }

    const x = e.clientX;
    const y = e.clientY;
    const radius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    const transition = (document as any).startViewTransition(() => {
      flushSync(update);
    });

    transition.ready.then(() => {
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${radius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 650,
          easing: "cubic-bezier(0.4, 0, 0.2, 1)",
          pseudoElement: "::view-transition-new(root)",
        }
      );
    });
  };
  const handleCompare = async () => {
    if (!oldFile || !newFile) {
      alert("Please upload both API specifications.");
      return;
    }

    setIsComparing(true);
    setApiError("");

    try {
      const result = await runImpactAnalysis(oldFile, newFile, depsFile ?? undefined);
      setApiResult(result);
      setRevertedIdx([]);
      setSelectedChange(
        result.comparison.modified_endpoints[0]?.changes[0]?.field ??
          result.comparison.removed_endpoints[0] ??
          result.comparison.added_endpoints[0] ??
          ""
      );
      setShowResults(true);
    } catch (e) {
      setApiError(e instanceof Error ? e.message : "Something went wrong");
      setShowResults(false);
    } finally {
      setIsComparing(false);
    }
  };

  // Everything below comes from the backend response.
  const findings: any[] = apiResult?.intelligence?.findings ?? [];

  // Same order as the backend builds its findings: removed endpoints,
  // added endpoints, then each changed field.
  const apiChanges: any[] = apiResult
    ? [
        ...apiResult.comparison.removed_endpoints.map((endpoint: string) => ({
          type: "endpoint_removed",
          field: endpoint,
          severity: "breaking",
        })),
        ...apiResult.comparison.added_endpoints.map((endpoint: string) => ({
          type: "endpoint_added",
          field: endpoint,
          severity: "non_breaking",
        })),
        ...apiResult.comparison.modified_endpoints.flatMap(
          (item: any) => item.changes
        ),
      ]
    : [];

  const changeRows = apiChanges.map((change, index) => ({
    ...describeChange(change),
    description: findings[index]?.explanation ?? "",
  }));

  const totalChanges = changeRows.length;

  const breakingChanges = changeRows.filter(
    (change) => change.changeType === "Breaking"
  ).length;

  const nonBreakingChanges = changeRows.filter(
    (change) => change.changeType === "Non-breaking"
  ).length;

  const riskLevel: string = apiResult?.risk?.level ?? "low";
  const riskLabel = riskLevel.charAt(0).toUpperCase() + riskLevel.slice(1);

  const intelligence = apiResult?.intelligence ?? {
    headline: "No analysis yet",
    release_recommendation: "Run a comparison first",
    findings: [],
    general_actions: [],
  };

  const affectedApps = (() => {
    const seen = new Map<string, { name: string; endpoint: string; risk: string }>();
    for (const item of apiResult?.impact?.affected_apps ?? []) {
      if (!seen.has(item.app)) {
        seen.set(item.app, {
          name: item.app,
          endpoint: item.endpoint,
          risk: riskLabel,
        });
      }
    }
    return Array.from(seen.values());
  })();

  const regressionTests = (apiResult?.tests ?? []).map((test: any) => {
    const row = changeRows.find((change) => change.field === test.field);
    return {
      name: test.field ? `${test.endpoint} · ${test.field}` : test.endpoint,
      description: test.test,
      priority: row?.changeType === "Breaking" ? "High" : "Medium",
    };
  });

    // What-if simulation. Uses the same rules as risk_scorer.py and
  // impact_analyzer.py, and never changes the real result.
  const simChanges: any[] = apiResult
    ? [
        ...apiResult.comparison.removed_endpoints.map((e: string) => ({
          type: "endpoint_removed", field: e, endpoint: e, severity: "breaking",
        })),
        ...apiResult.comparison.added_endpoints.map((e: string) => ({
          type: "endpoint_added", field: e, endpoint: e, severity: "non_breaking",
        })),
        ...apiResult.comparison.modified_endpoints.flatMap((m: any) =>
          m.changes.map((c: any) => ({ ...c, endpoint: m.endpoint }))
        ),
      ]
    : [];

  const simulation = (() => {
    if (!apiResult) return null;

    const kept = simChanges.filter((_, i) => !revertedIdx.includes(i));
    const reverted = simChanges.filter((_, i) => revertedIdx.includes(i));

    // Weights match risk_scorer.py: breaking 10, non-breaking 1, added endpoints 0
    let score = 0;
    for (const c of kept) {
      if (c.type === "endpoint_added") continue;
      score += c.severity === "breaking" ? 10 : 1;
    }

    const isCaused = (item: any) =>
      reverted.some((c) =>
        c.type === "endpoint_removed"
          ? item.reason === "endpoint removed" && item.endpoint === c.field
          : item.endpoint === c.endpoint && item.reason === `${c.type} on '${c.field}'`
      );

    const keptApps = new Set(
      (apiResult.impact?.affected_apps ?? [])
        .filter((item: any) => !isCaused(item))
        .map((item: any) => item.app)
    );
    score += 5 * keptApps.size;
    score = Math.min(score, 100);

    const level = score === 0 ? "none" : score <= 20 ? "low" : score <= 50 ? "medium" : "high";
    const keptBreaking = kept.some((c) => c.severity === "breaking");

    const releaseByLevel: Record<string, string> = {
      none: "Safe to release",
      low: "Safe to release, with the notes below",
      medium: "Review required",
      high: "Do not release until affected applications are updated",
    };
    const release =
      keptBreaking && (level === "none" || level === "low")
        ? "Review required"
        : releaseByLevel[level];

    return {
      score,
      level,
      release,
      apps: keptApps.size,
      breaking: kept.filter((c) => c.severity === "breaking").length,
    };
  })();
  const navigation = [
    { name: "Overview", icon: LayoutDashboard },
    { name: "API Comparison", icon: GitCompareArrows },
    { name: "AI Intelligence", icon: BrainCircuit },
  ];
  if (showIntro) {
    return <IntroSplash onFinish={() => setShowIntro(false)} />;
  }
  return (
    <div
      className={`app-container ${
        darkMode ? "dark-theme" : "light-theme"
      }`}
    >
      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-icon">
            <Activity size={23} />
          </div>

          <div>
            <h2>API DriftWatch</h2>
            <span>API CHANGE INTELLIGENCE</span>
          </div>

          <button
            className="mobile-close"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={20} />
          </button>
        </div>

        <div className="workspace-label">WORKSPACE</div>

        <nav className="navigation">
          {navigation.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.name}
                className={`nav-item ${
                  activePage === item.name ? "active" : ""
                }`}
                onClick={() => {
                  setActivePage(item.name);
                  setSidebarOpen(false);
                }}
              >
                <Icon size={19} />
                <span>{item.name}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <button
            className={`nav-item ${
              activePage === "Settings" ? "active" : ""
            }`}
            onClick={() => {
              setActivePage("Settings");
              setSidebarOpen(false);
            }}
          >
            <Settings size={19} />
            <span>Settings</span>
          </button>

          <button
            className={`nav-item ${
              activePage === "Help & Support" ? "active" : ""
            }`}
            onClick={() => {
              setActivePage("Help & Support");
              setSidebarOpen(false);
            }}
          >
            <CircleHelp size={19} />
            <span>Help & Support</span>
          </button>

          <div className="profile-wrapper">
            <button
              className="profile"
              onClick={() => setShowProfileMenu(!showProfileMenu)}
            >
              <div className="avatar">AD</div>

              <div className="profile-info">
                <strong>Admin User</strong>
                <span>Project Workspace</span>
              </div>

              <ChevronDown
                size={16}
                style={{
                  transform: showProfileMenu
                    ? "rotate(180deg)"
                    : "rotate(0deg)",
                  transition: "transform 0.2s",
                }}
              />
            </button>

            {showProfileMenu && (
              <div className="profile-dropdown">
                <button
                  onClick={() => {
                    setActivePage("Profile");
                    setShowProfileMenu(false);
                  }}
                >
                  My Profile
                </button>

                <button
                  onClick={() => {
                    setActivePage("Settings");
                    setShowProfileMenu(false);
                  }}
                >
                  Account Settings
                </button>
              </div>
            )}
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <button
            className="mobile-menu"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu size={22} />
          </button>

          <div className="breadcrumb">
            Workspace <span>/</span> {activePage}
          </div>

          <div className="topbar-actions">
               <button
              className={`theme-toggle ${darkMode ? "is-dark" : "is-light"}`}
              onClick={(e) => toggleTheme(e)}
              aria-label="Toggle theme"
              title={darkMode ? "Switch to light" : "Switch to dark"}
            >
              <span className="theme-toggle-track">
                <span className="theme-toggle-knob">
                  {darkMode ? <Moon size={14} /> : <Sun size={14} />}
                </span>
              </span>
            </button>
            <div style={{ position: "relative" }}>
              <button
                className="icon-button"
                onClick={() => setShowNotifications(!showNotifications)}
                title="Notifications"
              >
                <Bell size={19} />
                {apiResult && breakingChanges > 0 && (
                  <span className="notification-dot"></span>
                )}
              </button>

              {showNotifications && (
                <div
                  className="profile-dropdown"
                  style={{ right: 0, left: "auto", minWidth: 260 }}
                >
                  {!apiResult && <p>No notifications yet.</p>}
                  {apiResult && breakingChanges > 0 && (
                    <p>
                      {breakingChanges} breaking change
                      {breakingChanges === 1 ? "" : "s"} in the last
                      comparison.
                    </p>
                  )}
                  {apiResult && breakingChanges === 0 && (
                    <p>No breaking changes in the last comparison.</p>
                  )}
                </div>
              )}
            </div>

            <div className="topbar-avatar">AD</div>
          </div>
        </header>

        <div className="page-content">
          {/* AI INTELLIGENCE PAGE */}
          {activePage === "AI Intelligence" ? (
            <div className="intelligence-page">
              <h1>AI Intelligence</h1>
              <p>Understand API changes and their potential impact.</p>

              <div className="intelligence-card">
                <h2>Intelligence Overview</h2>
                <h3>{intelligence.headline}</h3>
              </div>

              <div className="intelligence-card">
                <h2>Release Recommendation</h2>
                <p>{intelligence.release_recommendation}</p>
              </div>

              <div className="intelligence-card">
                <h2>Detected Findings</h2>

                {intelligence.findings.map((finding: any, index: number) => (
                  <div key={index} className="finding-item">
                    <h3>{finding.title}</h3>

                    <p>
                      <strong>Endpoint:</strong> {finding.endpoint}
                    </p>

                    <p>
                      <strong>Severity:</strong> {finding.severity}
                    </p>

                    <p>{finding.explanation}</p>

                    <h4>Recommended Actions</h4>
                    <ul>
                      {finding.recommended_actions.map(
                        (action: string, actionIndex: number) => (
                          <li key={actionIndex}>{action}</li>
                        )
                      )}
                    </ul>

                    <h4>Affected Applications</h4>
                    <ul>
                      {finding.affected_apps.map(
                        (app: string, appIndex: number) => (
                          <li key={appIndex}>{app}</li>
                        )
                      )}
                    </ul>
                  </div>
                ))}
              </div>

              <div className="intelligence-card">
                <h2>General Recommendations</h2>
                <ul>
                  {intelligence.general_actions.map(
                    (action: string, index: number) => (
                      <li key={index}>{action}</li>
                    )
                  )}
                </ul>
              </div>
            </div>

          /* SETTINGS PAGE */
          ) : activePage === "Settings" ? (
            <div className="intelligence-page">
              <h1>Settings</h1>
              <p>Manage your API DriftWatch workspace preferences.</p>

              <div className="intelligence-card">
                <h2>General Settings</h2>

                <div className="setting-option">
                  <div>
                    <h3>Workspace Name</h3>
                    <p>Change your project workspace name.</p>
                  </div>

                  <input
                    type="text"
                    value={workspaceName}
                    onChange={(e) => setWorkspaceName(e.target.value)}
                    className="setting-input"
                  />
                </div>

                <p>Workspace Type: Project Workspace</p>
              </div>

              <div className="intelligence-card">
                <h2>Notification Settings</h2>
                <p>Choose which notifications you want to receive.</p>

                <div className="setting-option">
                  <div>
                    <h3>Breaking Change Alerts</h3>
                    <p>
                      Get notified when a breaking API change is detected.
                    </p>
                  </div>

                  <input
                    type="checkbox"
                    checked={breakingAlerts}
                    onChange={(e) =>
                      setBreakingAlerts(e.target.checked)
                    }
                  />
                </div>

                <div className="setting-option">
                  <div>
                    <h3>API Comparison Updates</h3>
                    <p>
                      Get notified about API comparison results.
                    </p>
                  </div>

                  <input
                    type="checkbox"
                    checked={comparisonAlerts}
                    onChange={(e) =>
                      setComparisonAlerts(e.target.checked)
                    }
                  />
                </div>

                <div className="setting-option">
                  <div>
                    <h3>Weekly Workspace Summary</h3>
                    <p>Receive a summary of workspace activity.</p>
                  </div>

                  <input
                    type="checkbox"
                    checked={weeklySummary}
                    onChange={(e) =>
                      setWeeklySummary(e.target.checked)
                    }
                  />
                </div>
              </div>

              <div className="intelligence-card">
                <h2>Appearance</h2>

                <div className="setting-option">
                  <div>
                    <h3>Dark Mode</h3>
                    <p>Switch between dark and light appearance.</p>
                  </div>

                  <input
                    type="checkbox"
                    checked={darkMode}
                    onChange={(e) => setDarkMode(e.target.checked)}
                  />
                </div>

                <p>
                  Current Theme: {darkMode ? "Dark" : "Light"}
                </p>
              </div>
            </div>

          /* HELP & SUPPORT PAGE */
          ) : activePage === "Help & Support" ? (
            <div className="intelligence-page">
              <h1>Help & Support</h1>
              <p>Find answers and get help with API DriftWatch.</p>

              <div className="intelligence-card">
                <h2>Help Centre</h2>
                <p>Welcome to API DriftWatch Help Centre.</p>
                <p>
                  Learn how to upload API specifications, compare APIs
                  and understand detected changes.
                </p>
              </div>

              <div className="intelligence-card">
                <h2>Frequently Asked Questions</h2>

                <div className="finding-item">
                  <h3>1. What is API DriftWatch?</h3>
                  <p>
                    API DriftWatch helps identify API changes and
                    understand their potential impact.
                  </p>
                </div>

                <div className="finding-item">
                  <h3>2. Which file formats are supported?</h3>
                  <p>
                    JSON, YAML and YML API specification files.
                  </p>
                </div>

                <div className="finding-item">
                  <h3>3. What is a breaking change?</h3>
                  <p>
                    A change that may cause existing applications using
                    the API to stop working correctly.
                  </p>
                </div>

                <div className="finding-item">
                  <h3>4. What is AI Intelligence?</h3>
                  <p>
                    It provides insights, release recommendations and
                    suggested actions for detected API changes.
                  </p>
                </div>
              </div>

              <div className="intelligence-card">
                <h2>Contact Support</h2>
                <p>
                  Need assistance? Contact your project administrator
                  for support.
                </p>
              </div>

              <div className="intelligence-card">
                <h2>Report an Issue</h2>
                <p>
                  Found a problem? You can report it to your project
                  administrator.
                </p>
              </div>
            </div>

          /* PROFILE PAGE */
          ) : activePage === "Profile" ? (
            <div className="intelligence-page">
              <h1>My Profile</h1>
              <p>View your account and workspace information.</p>

              <div className="intelligence-card">
                <div className="profile-details">
                  <div className="avatar profile-large-avatar">
                    AD
                  </div>
                  <h2>Admin User</h2>
                  <p>Administrator</p>
                </div>
              </div>

              <div className="intelligence-card">
                <h2>Account Information</h2>

                <div className="setting-option">
                  <strong>Username</strong>
                  <span>Admin User</span>
                </div>

                <div className="setting-option">
                  <strong>Role</strong>
                  <span>Administrator</span>
                </div>

                <div className="setting-option">
                  <strong>Workspace</strong>
                  <span>{workspaceName}</span>
                </div>

                <div className="setting-option">
                  <strong>Account Status</strong>
                  <span>Active</span>
                </div>
              </div>

              <div className="intelligence-card">
                <h2>Account Settings</h2>
                <p>
                  Manage your workspace preferences and notifications.
                </p>

                <button
                  className="primary-button"
                  onClick={() => setActivePage("Settings")}
                >
                  Open Settings
                </button>
              </div>
            </div>

          /* OVERVIEW PAGE */
          ) : (
            <>
              <section className="welcome-section">
                <div>
                  <div className="eyebrow">
                    <span className="status-dot"></span>
                    API MONITORING WORKSPACE
                  </div>

                  <h1>{activePage}</h1>

                  <p>
                    Monitor API changes, detect breaking modifications,
                    and understand their impact across your applications.
                  </p>
                </div>

                <button
                  className="primary-button"
                  onClick={() => setActivePage("API Comparison")}
                >
                  <GitCompareArrows size={18} />
                  Compare APIs
                </button>
              </section>

              <section className="stats-grid">
                <div className="stat-card">
                  <div className="stat-top">
                    <span>Total Comparisons</span>
                    <GitCompareArrows size={19} />
                  </div>
                  <h2>{apiResult ? 1 : "—"}</h2>
                  <p>{apiResult ? "Latest comparison complete" : "Comparisons will appear here"}</p>
                </div>

                <div className="stat-card">
                  <div className="stat-top">
                    <span>Breaking Changes</span>
                    <ShieldCheck size={19} />
                  </div>
                  <h2>{apiResult ? breakingChanges : "—"}</h2>
                  <p>{apiResult ? (breakingChanges > 0 ? "Review before release" : "None found") : "Awaiting API analysis"}</p>
                </div>

                <div className="stat-card">
                  <div className="stat-top">
                    <span>Affected Applications</span>
                    <Network size={19} />
                  </div>
                  <h2>{apiResult ? affectedApps.length : "—"}</h2>
                  <p>{apiResult ? (affectedApps.length > 0 ? "Teams to notify" : "No dependent apps") : "Awaiting impact analysis"}</p>
                </div>

                <div className="stat-card">
                  <div className="stat-top">
                    <span>API Health</span>
                    <Activity size={19} />
                  </div>
                  <h2>{apiResult ? riskLabel : "—"}</h2>
                  <p>{apiResult ? `Risk level: ${riskLabel}` : "No analysis available yet"}</p>
                </div>
              </section>

              <section className="comparison-section">
                <div className="section-heading">
                  <div>
                    <h2>API Comparison Workspace</h2>
                    <p>
                      Upload two API specifications to identify changes.
                    </p>
                  </div>

                  <span className="version-label">
                    OPENAPI / SWAGGER
                  </span>
                </div>

                <div className="upload-grid">
                  <div className="upload-card">
                    <div className="upload-card-heading">
                      <div className="file-icon">
                        <FileJson size={22} />
                      </div>

                      <div>
                        <h3>Old API Specification</h3>
                        <span>Previous version</span>
                      </div>
                    </div>

                    <label className="upload-area">
                      <Upload size={27} />
                      <strong>Upload old API</strong>
                      <span>
                        Select your previous API specification
                      </span>

                      <input
                        type="file"
                        accept=".json,.yaml,.yml"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];

                          setOldFile(null);
                          setOldError("");

                          if (!file) return;

                          const error = await validateFile(file);

                          if (error) {
                            setOldError(error);
                            return;
                          }

                          setOldFile(file);
                        }}
                      />

                      {oldFile && (
                        <span className="selected-file">
                          Selected: {oldFile.name}
                        </span>
                      )}
                    </label>

                    {oldError && (
                      <p className="upload-error">{oldError}</p>
                    )}
                  </div>

                  <div className="upload-card">
                    <div className="upload-card-heading">
                      <div className="file-icon new-file">
                        <FileJson size={22} />
                      </div>

                      <div>
                        <h3>New API Specification</h3>
                        <span>Updated version</span>
                      </div>
                    </div>

                    <label className="upload-area">
                      <Upload size={27} />
                      <strong>Upload new API</strong>
                      <span>
                        Select your updated API specification
                      </span>

                      <input
                        type="file"
                        accept=".json,.yaml,.yml"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];

                          setNewFile(null);
                          setNewError("");

                          if (!file) return;

                          const error = await validateFile(file);

                          if (error) {
                            setNewError(error);
                            return;
                          }

                          setNewFile(file);
                        }}
                      />

                      {newFile && (
                        <span className="selected-file">
                          Selected: {newFile.name}
                        </span>
                      )}
                    </label>

                    {newError && (
                      <p className="upload-error">{newError}</p>
                    )}
                  </div>
                </div>

                <div className="upload-card dependencies-card">
                  <div className="upload-card-heading">
                    <div className="file-icon">
                      <FileJson size={22} />
                    </div>

                    <div>
                      <h3>Dependencies (optional)</h3>
                      <span>Applications that use this API</span>
                    </div>
                  </div>

                  <label className="upload-area">
                    <Upload size={27} />
                    <strong>Upload dependency file</strong>
                    <span>JSON listing each app and the fields it reads</span>

                    <input
                      type="file"
                      accept=".json"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];

                        setDepsFile(null);
                        setDepsError("");

                        if (!file) return;

                        const error = await validateFile(file);

                        if (error) {
                          setDepsError(error);
                          return;
                        }

                        setDepsFile(file);
                      }}
                    />

                    {depsFile && (
                      <span className="selected-file">
                        Selected: {depsFile.name}
                      </span>
                    )}
                  </label>

                  {depsError && (
                    <p className="upload-error">{depsError}</p>
                  )}
                </div>

                <div className="comparison-footer">
                  <span>Supported formats: JSON, YAML</span>

                  <button
                    className="compare-button"
                    onClick={handleCompare}
                    disabled={isComparing}
                  >
                    <GitCompareArrows size={17} />

                    {isComparing ? (
                      <>
                        <span className="loading-spinner"></span>
                        Comparing...
                      </>
                    ) : (
                      "Compare Specifications"
                    )}
                  </button>
                </div>

                {apiError && <p className="upload-error">{apiError}</p>}
                <ApiRadar
                  active={isComparing}
                  completed={showResults && !!apiResult}
                  changesDetected={totalChanges}
                />

                {isComparing && (
                  <p className="selected-file">
                    The backend is waking up. This can take up to a minute the first time.
                  </p>
                )}
              </section>

              {showResults && apiResult && (
                <section className="results-section">
                  <ReleaseVerdict
                     recommendation={apiResult.intelligence.release_recommendation}
                     riskLevel={apiResult.risk.level}
                  />
                  <div className="section-heading">
                    <div>
                      <h2>API Comparison Results</h2>
                      <p>Summary of detected API changes</p>
                    </div>

                    <span className="version-label">COMPLETED</span>
                  </div>

                  <div
                    className="affected-app"
                    style={{
                      marginBottom: 16,
                      borderColor: breakingChanges > 0 ? "#ef4444" : "#22c55e",
                    }}
                  >
                    <div>
                      <h4>Release recommendation</h4>
                      <p>{intelligence.release_recommendation}</p>
                    </div>

                    <span className={`risk-badge ${riskLevel.toLowerCase()}`}>
                      {riskLabel} Risk
                    </span>
                  </div>

                  <div className="results-summary">
                    <div className="result-card">
                      <h3>{totalChanges}</h3>
                      <p>Total Changes</p>
                    </div>

                    <div className="result-card">
                      <h3>{breakingChanges}</h3>
                      <p>Breaking Changes</p>
                    </div>

                    <div className="result-card">
                      <h3>{nonBreakingChanges}</h3>
                      <p>Non-breaking Changes</p>
                    </div>
                  </div>

                  <div className="changes-table">
                    <h3>Detected Changes</h3>

                    <table>
                      <thead>
                        <tr>
                          <th>Field</th>
                          <th>Old API</th>
                          <th>New API</th>
                          <th>Change Type</th>
                          <th>What-if</th>
                        </tr>
                      </thead>

                      <tbody>
                        {changeRows.map((change, index) => {
                          const isReverted = revertedIdx.includes(index);
                          return (
                            <tr
                              key={index}
                              onClick={() => setSelectedChange(change.field)}
                              style={{ cursor: "pointer", opacity: isReverted ? 0.45 : 1 }}
                            >
                              <td>{change.field}</td>
                              <td>{change.oldValue}</td>
                              <td>{change.newValue}</td>
                              <td>
                                <span
                                  className={
                                    change.changeType === "Breaking"
                                      ? "breaking-badge"
                                      : "nonbreaking-badge"
                                  }
                                >
                                  {change.changeType}
                                </span>
                              </td>
                              <td>
                                <input
                                  type="checkbox"
                                  checked={isReverted}
                                  onClick={(e) => e.stopPropagation()}
                                  onChange={() =>
                                    setRevertedIdx((prev) =>
                                      prev.includes(index)
                                        ? prev.filter((i) => i !== index)
                                        : [...prev, index]
                                    )
                                  }
                                  aria-label={`Revert ${change.field} in simulation`}
                                />
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                                    <div className="whatif-panel">
                    <div className="whatif-header">
                      <div>
                        <h3>What-if release simulator</h3>
                        <p>
                          Tick a change in the table to see how the score and affected
                          apps would change if it were reverted. The real result is unchanged.
                        </p>
                      </div>

                      {revertedIdx.length > 0 && (
                        <button className="whatif-reset" onClick={() => setRevertedIdx([])}>
                          Reset
                        </button>
                      )}
                    </div>

                    {simulation && (
                      <div className="whatif-grid">
                        <div className="whatif-card">
                          <span>Current score</span>
                          <strong>{apiResult.risk.score}</strong>
                          <small>{riskLabel}</small>
                        </div>

                        <div className="whatif-arrow">→</div>

                        <div className={`whatif-card whatif-${simulation.level}`}>
                          <span>Simulated score</span>
                          <strong>{simulation.score}</strong>
                          <small>
                            {simulation.level.charAt(0).toUpperCase() + simulation.level.slice(1)}
                          </small>
                        </div>

                        <div className="whatif-card">
                          <span>Affected apps</span>
                          <strong>{simulation.apps}</strong>
                          <small>{affectedApps.length} currently</small>
                        </div>

                        <div className="whatif-card whatif-wide">
                          <span>Release recommendation</span>
                          <strong>{simulation.release}</strong>
                          <small>
                            {simulation.breaking} breaking{" "}
                            {simulation.breaking === 1 ? "change" : "changes"} remaining
                          </small>
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="change-details">
                    <h3>API Change Details</h3>

                    {changeRows
                      .filter((change) => change.field === selectedChange)
                      .map((change, index) => (
                        <div
                          className="change-details-content"
                          key={index}
                        >
                          <div className="detail-row">
                            <span>Changed Field</span>
                            <strong>{change.field}</strong>
                          </div>

                          <div className="detail-row">
                            <span>Old API</span>
                            <strong>{change.oldValue}</strong>
                          </div>

                          <div className="detail-row">
                            <span>New API</span>
                            <strong>{change.newValue}</strong>
                          </div>

                          <div className="detail-row">
                            <span>Change Type</span>
                            <span
                              className={`change-type-badge ${change.changeType.toLowerCase()}`}
                            >
                              {change.changeType}
                            </span>
                          </div>

                          <div className="detail-description">
                            <span>Description</span>
                            <p>{change.description}</p>
                          </div>
                        </div>
                      ))}
                  </div>

                  <div className="blast-radius">
                    <h3>API Blast Radius</h3>
                    <p>
                      Applications potentially affected by API changes
                    </p>

                    <div className="affected-apps">
                      {affectedApps.length === 0 && (
                        <p>No affected applications found.</p>
                      )}

                      {affectedApps.map((app) => (
                        <div className="affected-app" key={app.name}>
                          <div>
                            <h4>{app.name}</h4>
                            <p>{app.endpoint}</p>
                          </div>

                          <span
                            className={`risk-badge ${app.risk.toLowerCase()}`}
                          >
                            {app.risk} Risk
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="regression-tests">
                    <h3>Suggested Regression Tests</h3>
                    <p>
                      Recommended tests based on detected API changes
                    </p>

                    <div className="regression-table-wrapper">
                      <table className="regression-table">
                        <thead>
                          <tr>
                            <th>Test Case</th>
                            <th>Description</th>
                            <th>Priority</th>
                          </tr>
                        </thead>

                        <tbody>
                          {regressionTests.map((test: any, index: number) => (
                            <tr key={index}>
                              <td>{test.name}</td>
                              <td>{test.description}</td>
                              <td>
                                <span
                                  className={`priority-badge ${test.priority.toLowerCase()}`}
                                >
                                  {test.priority}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </section>
              )}

              <section className="activity-section">
                <div className="section-heading">
                  <div>
                    <h2>Recent Activity</h2>
                    <p>Your most recent comparison appears here.</p>
                  </div>

                  <ArrowUpRight size={19} />
                </div>

                {apiResult ? (
                  <div className="affected-app">
                    <div>
                      <h4>Last comparison</h4>
                      <p>
                        {apiResult.comparison.summary.breaking} breaking,{" "}
                        {apiResult.comparison.summary.non_breaking} non-breaking
                        changes
                      </p>
                    </div>

                    <span className={`risk-badge ${riskLevel.toLowerCase()}`}>
                      {riskLabel} Risk
                    </span>
                  </div>
                ) : (
                  <div className="empty-state">
                    <div className="empty-icon">
                      <Activity size={27} />
                    </div>

                    <h3>No comparison activity yet</h3>
                    <p>
                      Upload your first pair of API specifications
                      to start monitoring changes.
                    </p>
                  </div>
                )}
              </section>

              <footer className="footer">
                <span>API DriftWatch © 2026</span>
                <span>API Change Intelligence Platform</span>
              </footer>
            </>
          )}
        </div>
      </main>
    </div>
  );
}

export default App;