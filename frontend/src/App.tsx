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
  Search,
  Upload,
  FileJson,
  ArrowUpRight,
  ChevronDown,
  CircleHelp,
  Menu,
  X,
} from "lucide-react";
import "./App.css";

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
  const [selectedChange, setSelectedChange] = useState("restaurant");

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

  const handleCompare = () => {
    if (!oldFile || !newFile) {
      alert("Please upload both API specifications.");
      return;
    }

    setIsComparing(true);

    setTimeout(() => {
      setIsComparing(false);
      setShowResults(true);
    }, 2000);
  };

  const mockChanges = [
    {
      field: "restaurant",
      oldValue: "restaurant",
      newValue: "name",
      changeType: "Breaking",
      description: "API field renamed",
    },
    {
      field: "rating",
      oldValue: "Not available",
      newValue: "number",
      changeType: "Non-breaking",
      description: "New optional field added",
    },
  ];

  const mockIntelligence = {
    headline: "1 breaking change detected",
    release_recommendation:
      "Do not release until affected applications are updated",
    findings: [
      {
        endpoint: "/api/restaurant",
        severity: "breaking",
        title: "Possible field rename",
        explanation:
          "The 'restaurant' field appears to have been renamed to 'name'. Consumers that read 'restaurant' may no longer get a value.",
        recommended_actions: [
          "Confirm the rename is intended, then update consumers to read 'name'.",
        ],
        affected_apps: [
          "Restaurant Web App",
          "Mobile Ordering App",
        ],
      },
    ],
    general_actions: [
      "Check all dependent applications listed for each breaking change.",
      "Run regression tests before deployment.",
    ],
  };

  const totalChanges = mockChanges.length;

  const breakingChanges = mockChanges.filter(
    (change) => change.changeType === "Breaking"
  ).length;

  const nonBreakingChanges = mockChanges.filter(
    (change) => change.changeType === "Non-breaking"
  ).length;

  const navigation = [
    { name: "Overview", icon: LayoutDashboard },
    { name: "API Comparison", icon: GitCompareArrows },
    { name: "Blast Radius", icon: Network },
    { name: "Risk Analysis", icon: ShieldCheck },
    { name: "AI Intelligence", icon: BrainCircuit },
  ];

  const affectedApps = [
    {
      name: "Restaurant Web App",
      endpoint: "/api/restaurant",
      risk: "High",
    },
    {
      name: "Mobile Ordering App",
      endpoint: "/api/restaurant",
      risk: "Medium",
    },
    {
      name: "Admin Dashboard",
      endpoint: "/api/restaurant",
      risk: "Low",
    },
  ];

  const regressionTests = [
    {
      name: "Restaurant API Response Test",
      description:
        "Verify the renamed restaurant field returns the correct value.",
      priority: "High",
    },
    {
      name: "Restaurant Field Validation",
      description: "Check that the new name field is present and valid.",
      priority: "High",
    },
    {
      name: "Rating Field Test",
      description: "Verify the rating field returns a valid number.",
      priority: "Medium",
    },
  ];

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
            <button className="icon-button">
              <Search size={19} />
            </button>

            <button className="icon-button">
              <Bell size={19} />
              <span className="notification-dot"></span>
            </button>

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
                <h3>{mockIntelligence.headline}</h3>
              </div>

              <div className="intelligence-card">
                <h2>Release Recommendation</h2>
                <p>{mockIntelligence.release_recommendation}</p>
              </div>

              <div className="intelligence-card">
                <h2>Detected Findings</h2>

                {mockIntelligence.findings.map((finding, index) => (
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
                        (action, actionIndex) => (
                          <li key={actionIndex}>{action}</li>
                        )
                      )}
                    </ul>

                    <h4>Affected Applications</h4>
                    <ul>
                      {finding.affected_apps.map((app, appIndex) => (
                        <li key={appIndex}>{app}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>

              <div className="intelligence-card">
                <h2>General Recommendations</h2>
                <ul>
                  {mockIntelligence.general_actions.map(
                    (action, index) => (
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
                  <h2>—</h2>
                  <p>Comparisons will appear here</p>
                </div>

                <div className="stat-card">
                  <div className="stat-top">
                    <span>Breaking Changes</span>
                    <ShieldCheck size={19} />
                  </div>
                  <h2>—</h2>
                  <p>Awaiting API analysis</p>
                </div>

                <div className="stat-card">
                  <div className="stat-top">
                    <span>Affected Applications</span>
                    <Network size={19} />
                  </div>
                  <h2>—</h2>
                  <p>Awaiting impact analysis</p>
                </div>

                <div className="stat-card">
                  <div className="stat-top">
                    <span>API Health</span>
                    <Activity size={19} />
                  </div>
                  <h2>—</h2>
                  <p>No analysis available yet</p>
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
              </section>

              {showResults && (
                <section className="results-section">
                  <div className="section-heading">
                    <div>
                      <h2>API Comparison Results</h2>
                      <p>Summary of detected API changes</p>
                    </div>

                    <span className="version-label">COMPLETED</span>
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
                        </tr>
                      </thead>

                      <tbody>
                        {mockChanges.map((change, index) => (
                          <tr
                            key={index}
                            onClick={() =>
                              setSelectedChange(change.field)
                            }
                            style={{ cursor: "pointer" }}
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
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="change-details">
                    <h3>API Change Details</h3>

                    {mockChanges
                      .filter(
                        (change) => change.field === selectedChange
                      )
                      .map((change) => (
                        <div
                          className="change-details-content"
                          key={change.field}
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
                          {regressionTests.map((test) => (
                            <tr key={test.name}>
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
                    <p>
                      Your API comparison history will appear here.
                    </p>
                  </div>

                  <ArrowUpRight size={19} />
                </div>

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