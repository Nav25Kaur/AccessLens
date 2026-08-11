import { useEffect, useMemo, useState } from "react";
import "./App.css";

const API_URL = "http://127.0.0.1:8000";

const severityOrder = {
  critical: 4,
  serious: 3,
  moderate: 2,
  minor: 1,
};

const recommendationMap = {
  "image-alt":
    "Add meaningful alternative text to informative images. Decorative images should use an empty alt attribute.",
  label:
    "Associate every form control with a clear, visible label so screen-reader users understand what information is required.",
  "color-contrast":
    "Increase foreground and background contrast so text remains readable for users with low vision.",
  landmark:
    "Use semantic landmarks such as main, nav, header, footer and aside to provide a clear page structure.",
  "document-title":
    "Give the page a descriptive and meaningful title using the HTML title element.",
  heading:
    "Organize headings logically so users can understand page structure and navigate efficiently.",
  "button-name":
    "Give buttons accessible names that clearly describe their purpose.",
  "link-name":
    "Give links meaningful accessible names that explain where the link will take the user.",
  keyboard:
    "Ensure interactive elements can be reached and operated using only the keyboard.",
  aria:
    "Review ARIA attributes and prefer native semantic HTML whenever possible.",
  "duplicate-id":
    "Ensure every HTML id value is unique on the page.",
};

function App() {
  const [url, setUrl] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [history, setHistory] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("accesslens-history")) || [];
    } catch {
      return [];
    }
  });

  const [severityFilter, setSeverityFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [sortOrder, setSortOrder] = useState("severity");
  const [expandedIssues, setExpandedIssues] = useState({});
  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem("accesslens-dark-mode") === "true";
  });

  const [toast, setToast] = useState("");
  const [activeSection, setActiveSection] = useState("scanner");

  useEffect(() => {
    localStorage.setItem(
      "accesslens-history",
      JSON.stringify(history)
    );
  }, [history]);

  useEffect(() => {
    localStorage.setItem(
      "accesslens-dark-mode",
      String(darkMode)
    );
  }, [darkMode]);

  useEffect(() => {
    if (!toast) return;

    const timer = setTimeout(() => {
      setToast("");
    }, 2500);

    return () => clearTimeout(timer);
  }, [toast]);

  const showToast = (message) => {
    setToast(message);
  };

  const formatUrl = (value) => {
    let formatted = value.trim();

    if (
      !formatted.startsWith("http://") &&
      !formatted.startsWith("https://")
    ) {
      formatted = "https://" + formatted;
    }

    return formatted;
  };

  const scanWebsite = async (scanUrl = url) => {
    if (!scanUrl.trim()) {
      setError("Please enter a website URL.");
      return;
    }

    const formattedUrl = formatUrl(scanUrl);

    setLoading(true);
    setError("");
    setResult(null);
    setSeverityFilter("all");
    setSearchTerm("");
    setExpandedIssues({});

    try {
      const response = await fetch(`${API_URL}/scan`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          url: formattedUrl,
        }),
      });

      if (!response.ok) {
        let message = "Scan failed.";

        try {
          const body = await response.json();

          if (body.detail) {
            message = body.detail;
          }
        } catch {
          // Ignore invalid error response.
        }

        throw new Error(message);
      }

      const data = await response.json();

      const safeData = {
        url: data.url || formattedUrl,
        title: data.title || "Website",
        violations: Array.isArray(data.violations)
          ? data.violations
          : [],
        passes: Array.isArray(data.passes)
          ? data.passes
          : [],
        incomplete: Array.isArray(data.incomplete)
          ? data.incomplete
          : [],
      };

      setResult(safeData);
      setUrl(safeData.url);

      const passed = safeData.passes.length;
      const violations = safeData.violations.length;
      const total = passed + violations;

      const score =
        total === 0
          ? 100
          : Math.round((passed / total) * 100);

      const historyItem = {
        id: Date.now(),
        url: safeData.url,
        title: safeData.title,
        score,
        violations,
        passes: safeData.passes.length,
        incomplete: safeData.incomplete.length,
        date: new Date().toLocaleString(),
      };

      setHistory((previous) => [
        historyItem,
        ...previous.filter(
          (item) => item.url !== safeData.url
        ),
      ]);

      setActiveSection("scanner");
      showToast("Accessibility scan completed");
    } catch (err) {
      console.error(err);

      setError(
        err.message ||
          "Unable to scan this website. Make sure the AccessLens backend is running."
      );
    } finally {
      setLoading(false);
    }
  };

  const score = useMemo(() => {
    if (!result) return 0;

    const passed = result.passes.length;
    const violations = result.violations.length;
    const total = passed + violations;

    if (total === 0) return 100;

    return Math.round((passed / total) * 100);
  }, [result]);

  const scoreClass = useMemo(() => {
    if (score >= 90) return "excellent";
    if (score >= 70) return "good";
    if (score >= 50) return "warning";
    return "danger";
  }, [score]);

  const severity = useMemo(() => {
    if (!result) {
      return {
        critical: 0,
        serious: 0,
        moderate: 0,
        minor: 0,
      };
    }

    return {
      critical: result.violations.filter(
        (item) => item.impact === "critical"
      ).length,

      serious: result.violations.filter(
        (item) => item.impact === "serious"
      ).length,

      moderate: result.violations.filter(
        (item) => item.impact === "moderate"
      ).length,

      minor: result.violations.filter(
        (item) => item.impact === "minor"
      ).length,
    };
  }, [result]);

  const getRecommendation = (violation) => {
    const id = (violation.id || "").toLowerCase();

    for (const key of Object.keys(recommendationMap)) {
      if (id.includes(key)) {
        return recommendationMap[key];
      }
    }

    const text = `
      ${violation.help || ""}
      ${violation.description || ""}
    `.toLowerCase();

    if (text.includes("contrast")) {
      return recommendationMap["color-contrast"];
    }

    if (text.includes("label")) {
      return recommendationMap.label;
    }

    if (text.includes("keyboard")) {
      return recommendationMap.keyboard;
    }

    if (text.includes("heading")) {
      return recommendationMap.heading;
    }

    if (
      text.includes("image") ||
      text.includes("alt")
    ) {
      return recommendationMap["image-alt"];
    }

    if (text.includes("landmark")) {
      return recommendationMap.landmark;
    }

    if (text.includes("aria")) {
      return recommendationMap.aria;
    }

    return (
      violation.help ||
      "Review the axe-core remediation guidance for this accessibility issue."
    );
  };

  const filteredViolations = useMemo(() => {
    if (!result) return [];

    const search = searchTerm.toLowerCase().trim();

    const filtered = result.violations.filter(
      (violation) => {
        const matchesSeverity =
          severityFilter === "all" ||
          violation.impact === severityFilter;

        const matchesSearch =
          !search ||
          `
            ${violation.id || ""}
            ${violation.help || ""}
            ${violation.description || ""}
          `
            .toLowerCase()
            .includes(search);

        return matchesSeverity && matchesSearch;
      }
    );

    return [...filtered].sort((a, b) => {
      if (sortOrder === "severity") {
        return (
          (severityOrder[b.impact] || 0) -
          (severityOrder[a.impact] || 0)
        );
      }

      if (sortOrder === "name") {
        return (a.help || "").localeCompare(
          b.help || ""
        );
      }

      if (sortOrder === "id") {
        return (a.id || "").localeCompare(
          b.id || ""
        );
      }

      return 0;
    });
  }, [
    result,
    severityFilter,
    searchTerm,
    sortOrder,
  ]);

  const categories = useMemo(() => {
    if (!result) return {};

    const counts = {};

    result.violations.forEach((violation) => {
      const tags = violation.tags || [];

      tags.forEach((tag) => {
        if (
          tag.startsWith("wcag") ||
          tag.startsWith("best-practice")
        ) {
          counts[tag] = (counts[tag] || 0) + 1;
        }
      });
    });

    return counts;
  }, [result]);

  const recommendations = useMemo(() => {
    if (!result) return [];

    const list = [];

    if (severity.critical > 0) {
      list.push({
        priority: "critical",
        title: "Fix critical issues first",
        text: `${severity.critical} critical ${
          severity.critical === 1
            ? "issue requires"
            : "issues require"
        } immediate attention.`,
      });
    }

    if (severity.serious > 0) {
      list.push({
        priority: "serious",
        title: "Address serious violations",
        text: `${severity.serious} serious ${
          severity.serious === 1
            ? "violation may"
            : "violations may"
        } significantly affect users.`,
      });
    }

    if (severity.moderate > 0) {
      list.push({
        priority: "moderate",
        title: "Review moderate issues",
        text: `${severity.moderate} moderate ${
          severity.moderate === 1
            ? "issue should"
            : "issues should"
        } be addressed.`,
      });
    }

    if (severity.minor > 0) {
      list.push({
        priority: "minor",
        title: "Clean up minor issues",
        text: `${severity.minor} minor ${
          severity.minor === 1
            ? "issue remains"
            : "issues remain"
        } as final polish.`,
      });
    }

    if (result.violations.length === 0) {
      list.push({
        priority: "success",
        title: "Excellent result",
        text:
          "No automated accessibility violations were detected.",
      });
    }

    return list;
  }, [result, severity]);

  const totalChecks = useMemo(() => {
    if (!result) return 0;

    return (
      result.passes.length +
      result.violations.length +
      result.incomplete.length
    );
  }, [result]);

  const passPercentage = useMemo(() => {
    if (!result || totalChecks === 0) return 100;

    return Math.round(
      (result.passes.length / totalChecks) * 100
    );
  }, [result, totalChecks]);

  const toggleIssue = (id) => {
    setExpandedIssues((previous) => ({
      ...previous,
      [id]: !previous[id],
    }));
  };

  const copyText = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast("Copied to clipboard");
    } catch {
      showToast("Unable to copy");
    }
  };

  const exportJSON = () => {
    if (!result) return;

    const report = {
      generatedAt: new Date().toISOString(),
      product: "AccessLens",
      engine: "axe-core",
      score,
      url: result.url,
      title: result.title,
      summary: {
        violations: result.violations.length,
        passes: result.passes.length,
        incomplete: result.incomplete.length,
      },
      severity,
      violations: result.violations,
      passes: result.passes,
      incomplete: result.incomplete,
    };

    const blob = new Blob(
      [JSON.stringify(report, null, 2)],
      {
        type: "application/json",
      }
    );

    const downloadUrl =
      URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = downloadUrl;
    link.download = "accesslens-report.json";
    link.click();

    URL.revokeObjectURL(downloadUrl);

    showToast("JSON report exported");
  };

  const exportCSV = () => {
    if (!result) return;

    const header = [
      "Rule ID",
      "Impact",
      "Issue",
      "Description",
      "Help URL",
    ];

    const rows = result.violations.map(
      (item) => [
        item.id || "",
        item.impact || "",
        item.help || "",
        item.description || "",
        item.helpUrl || "",
      ]
    );

    const csv = [header, ...rows]
      .map((row) =>
        row
          .map(
            (value) =>
              `"${String(value).replace(
                /"/g,
                '""'
              )}"`
          )
          .join(",")
      )
      .join("\n");

    const blob = new Blob([csv], {
      type: "text/csv",
    });

    const downloadUrl =
      URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = downloadUrl;
    link.download = "accesslens-issues.csv";
    link.click();

    URL.revokeObjectURL(downloadUrl);

    showToast("CSV report exported");
  };

  const copySummary = () => {
    if (!result) return;

    const text = `
AccessLens Accessibility Report

Website: ${result.url}
Title: ${result.title}
Accessibility Score: ${score}/100

Violations: ${result.violations.length}
Passed Rules: ${result.passes.length}
Incomplete: ${result.incomplete.length}

Critical: ${severity.critical}
Serious: ${severity.serious}
Moderate: ${severity.moderate}
Minor: ${severity.minor}
`.trim();

    copyText(text);
  };

  const clearHistory = () => {
    if (
      window.confirm(
        "Clear all scan history?"
      )
    ) {
      setHistory([]);
      showToast("Scan history cleared");
    }
  };

  const deleteHistoryItem = (id) => {
    setHistory((previous) =>
      previous.filter(
        (item) => item.id !== id
      )
    );

    showToast("Scan removed");
  };

  const scrollTo = (id) => {
    document
      .getElementById(id)
      ?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
  };

  const scoreMessage =
    score >= 90
      ? "Excellent accessibility foundation."
      : score >= 70
      ? "Good foundation with opportunities to improve."
      : score >= 50
      ? "Several accessibility issues require attention."
      : "Significant accessibility improvements are recommended.";

  return (
    <div className={`app ${darkMode ? "dark" : ""}`}>
      {toast && (
        <div className="toast">
          <span className="toast-icon">✓</span>
          {toast}
        </div>
      )}

      <header className="topbar">
        <div className="topbar-inner">
          <button
            className="brand"
            onClick={() => scrollTo("top")}
          >
            <div className="brand-mark">
              <span>A</span>
              <i></i>
            </div>

            <div className="brand-copy">
              <h1>AccessLens</h1>
              <span>Web Accessibility Intelligence</span>
            </div>
          </button>

          <nav className="nav-links">
            <button
              className={
                activeSection === "scanner"
                  ? "active"
                  : ""
              }
              onClick={() => {
                setActiveSection("scanner");
                scrollTo("top");
              }}
            >
              Scanner
            </button>

            <button
              className={
                activeSection === "history"
                  ? "active"
                  : ""
              }
              onClick={() => {
                setActiveSection("history");
                scrollTo("history");
              }}
            >
              History
              {history.length > 0 && (
                <span className="nav-count">
                  {history.length}
                </span>
              )}
            </button>
          </nav>

          <div className="top-actions">
            <div className="system-status">
              <span className="online-dot"></span>
              Scanner Ready
            </div>

            <button
              className="theme-button"
              onClick={() =>
                setDarkMode(!darkMode)
              }
              title="Toggle theme"
              aria-label="Toggle theme"
            >
              {darkMode ? "☀" : "☾"}
            </button>
          </div>
        </div>
      </header>

      <main
        className="main-container"
        id="top"
      >
        <section className="hero-section">
          <div className="hero-grid">
            <div className="hero-content">
              <div className="hero-eyebrow">
                <span className="eyebrow-dot"></span>
                WCAG 2.2
                <span>•</span>
                AXE-CORE
                <span>•</span>
                AUTOMATED ANALYSIS
              </div>

              <h2>
                Build digital
                <br />
                experiences that
                <span> work for everyone.</span>
              </h2>

              <p className="hero-description">
                AccessLens analyzes public websites for
                accessibility barriers, identifies affected
                elements, and translates technical findings
                into actionable remediation guidance.
              </p>

              <div className="scan-container">
                <div className="scan-input-wrapper">
                  <span className="url-icon">
                    ↗
                  </span>

                  <input
                    value={url}
                    onChange={(e) =>
                      setUrl(e.target.value)
                    }
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        scanWebsite();
                      }
                    }}
                    placeholder="https://example.com"
                    aria-label="Website URL"
                  />

                  {url && (
                    <button
                      className="clear-input"
                      onClick={() => setUrl("")}
                      aria-label="Clear URL"
                    >
                      ×
                    </button>
                  )}
                </div>

                <button
                  className="primary-scan-button"
                  onClick={() => scanWebsite()}
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <span className="button-spinner"></span>
                      Analyzing
                    </>
                  ) : (
                    <>
                      Scan Website
                      <span>→</span>
                    </>
                  )}
                </button>
              </div>

              {error && (
                <div className="error-message">
                  <span>!</span>
                  <div>
                    <strong>Scan failed</strong>
                    <p>{error}</p>
                  </div>
                </div>
              )}

              <div className="hero-meta">
                <span>
                  <b>✓</b> Automated WCAG checks
                </span>
                <span>
                  <b>✓</b> axe-core powered
                </span>
                <span>
                  <b>✓</b> Developer-ready reports
                </span>
              </div>
            </div>

            <div className="hero-visual">
              <div className="visual-orbit orbit-one"></div>
              <div className="visual-orbit orbit-two"></div>

              <div className="visual-card main-visual-card">
                <div className="visual-card-header">
                  <div className="mini-brand">
                    <span></span>
                    AccessLens
                  </div>

                  <span className="live-pill">
                    <i></i>
                    LIVE
                  </span>
                </div>

                <div className="visual-score">
                  <div className="visual-score-ring">
                    <strong>87</strong>
                    <span>/100</span>
                  </div>

                  <div>
                    <span>ACCESSIBILITY</span>
                    <strong>Good foundation</strong>
                    <small>12 findings detected</small>
                  </div>
                </div>

                <div className="visual-bars">
                  <div>
                    <span>
                      <i className="bar-critical"></i>
                      Critical
                    </span>
                    <b>1</b>
                  </div>

                  <div>
                    <span>
                      <i className="bar-serious"></i>
                      Serious
                    </span>
                    <b>3</b>
                  </div>

                  <div>
                    <span>
                      <i className="bar-moderate"></i>
                      Moderate
                    </span>
                    <b>6</b>
                  </div>

                  <div>
                    <span>
                      <i className="bar-minor"></i>
                      Minor
                    </span>
                    <b>2</b>
                  </div>
                </div>

                <div className="visual-footer">
                  <span>WCAG coverage</span>
                  <strong>94%</strong>
                </div>
              </div>

              <div className="floating-card floating-top">
                <span className="floating-icon">✓</span>
                <div>
                  <strong>axe-core</strong>
                  <small>Analysis engine</small>
                </div>
              </div>

              <div className="floating-card floating-bottom">
                <span className="floating-icon">✦</span>
                <div>
                  <strong>Actionable fixes</strong>
                  <small>Developer guidance</small>
                </div>
              </div>
            </div>
          </div>
        </section>

        {loading && (
          <section className="loading-panel">
            <div className="loading-animation">
              <div className="loading-ring"></div>
              <div className="loading-center">A</div>
            </div>

            <div className="loading-copy">
              <span className="loading-label">
                ANALYSIS IN PROGRESS
              </span>

              <h3>Analyzing your website</h3>

              <p>
                Opening the page, evaluating its
                accessibility tree, and running
                automated axe-core rules.
              </p>

              <div className="loading-progress">
                <span></span>
              </div>

              <small>
                This may take a few moments...
              </small>
            </div>
          </section>
        )}

        {result && !loading && (
          <section className="results-section">
            <div className="result-header">
              <div className="result-title">
                <div className="result-icon">
                  ✓
                </div>

                <div>
                  <div className="overline">
                    SCAN COMPLETE
                  </div>

                  <h2>
                    {result.title || "Website"}
                  </h2>

                  <a
                    href={result.url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {result.url}
                    <span>↗</span>
                  </a>
                </div>
              </div>

              <div className="result-actions">
                <button
                  className="secondary-button"
                  onClick={copySummary}
                >
                  ⧉ Copy Summary
                </button>

                <button
                  className="secondary-button"
                  onClick={exportJSON}
                >
                  ↓ JSON
                </button>

                <button
                  className="secondary-button"
                  onClick={exportCSV}
                >
                  ↓ CSV
                </button>

                <button
                  className="secondary-button"
                  onClick={() => window.print()}
                >
                  Print
                </button>

                <button
                  className="primary-small-button"
                  onClick={() =>
                    scanWebsite(result.url)
                  }
                >
                  ↻ Rescan
                </button>
              </div>
            </div>

            <div className="scan-summary-line">
              <div>
                <span className="status-dot"></span>
                Analysis completed successfully
              </div>

              <span>
                Powered by Playwright + axe-core
              </span>
            </div>

            <div className="dashboard">
              <div className="score-card dashboard-card">
                <div className="card-header">
                  <div>
                    <span className="card-label">
                      ACCESSIBILITY SCORE
                    </span>

                    <h3>Overall health</h3>
                  </div>

                  <span
                    className={`score-status ${scoreClass}`}
                  >
                    {score >= 90
                      ? "Excellent"
                      : score >= 70
                      ? "Good"
                      : score >= 50
                      ? "Needs Work"
                      : "Poor"}
                  </span>
                </div>

                <div className="score-display">
                  <div
                    className={`score-ring ${scoreClass}`}
                  >
                    <div className="score-ring-inner">
                      <strong>{score}</strong>
                      <span>/100</span>
                    </div>
                  </div>

                  <div className="score-insight">
                    <strong>
                      {scoreMessage}
                    </strong>

                    <p>
                      {result.violations.length} detected
                      violations across{" "}
                      {totalChecks} analyzed rules.
                    </p>
                  </div>
                </div>

                <div className="score-scale">
                  <span>Needs work</span>
                  <div>
                    <i></i>
                    <i></i>
                    <i></i>
                    <i></i>
                  </div>
                  <span>Excellent</span>
                </div>
              </div>

              <div className="overview-card dashboard-card">
                <div className="card-header">
                  <div>
                    <span className="card-label">
                      SCAN OVERVIEW
                    </span>

                    <h3>Results at a glance</h3>
                  </div>
                </div>

                <div className="stats-grid">
                  <div className="stat-box danger-stat">
                    <div className="stat-top">
                      <span>Violations</span>
                      <i>!</i>
                    </div>

                    <strong>
                      {result.violations.length}
                    </strong>

                    <small>Need attention</small>
                  </div>

                  <div className="stat-box success-stat">
                    <div className="stat-top">
                      <span>Passed</span>
                      <i>✓</i>
                    </div>

                    <strong>
                      {result.passes.length}
                    </strong>

                    <small>Rules passed</small>
                  </div>

                  <div className="stat-box warning-stat">
                    <div className="stat-top">
                      <span>Incomplete</span>
                      <i>?</i>
                    </div>

                    <strong>
                      {result.incomplete.length}
                    </strong>

                    <small>Need review</small>
                  </div>

                  <div className="stat-box neutral-stat">
                    <div className="stat-top">
                      <span>Total checks</span>
                      <i>◈</i>
                    </div>

                    <strong>{totalChecks}</strong>

                    <small>Analyzed rules</small>
                  </div>
                </div>
              </div>
            </div>

            <section className="analytics-strip">
              <div className="analytics-item">
                <span>PASS RATE</span>
                <strong>{passPercentage}%</strong>
                <div className="analytics-progress">
                  <i
                    style={{
                      width: `${passPercentage}%`,
                    }}
                  ></i>
                </div>
              </div>

              <div className="analytics-divider"></div>

              <div className="analytics-item">
                <span>CRITICAL + SERIOUS</span>
                <strong>
                  {severity.critical +
                    severity.serious}
                </strong>
                <small>
                  High-impact findings
                </small>
              </div>

              <div className="analytics-divider"></div>

              <div className="analytics-item">
                <span>RULE COVERAGE</span>
                <strong>{totalChecks}</strong>
                <small>Automated checks evaluated</small>
              </div>

              <div className="analytics-divider"></div>

              <div className="analytics-item">
                <span>ENGINE</span>
                <strong>AXE</strong>
                <small>Automated accessibility analysis</small>
              </div>
            </section>

            <section className="improvement-section">
              <div className="section-title-row">
                <div>
                  <span className="card-label">
                    INTELLIGENT ACTION PLAN
                  </span>

                  <h3>
                    Turn findings into fixes
                  </h3>

                  <p>
                    Prioritized remediation guidance
                    generated from your scan results.
                  </p>
                </div>

                <div className="ai-badge">
                  <span>✦</span>
                  Remediation Assistant
                </div>
              </div>

              <div className="recommendation-grid">
                {recommendations.map(
                  (item, index) => (
                    <div
                      className={`recommendation-card ${item.priority}`}
                      key={index}
                    >
                      <div className="recommendation-number">
                        {String(index + 1).padStart(
                          2,
                          "0"
                        )}
                      </div>

                      <div className="recommendation-content">
                        <span className="recommendation-priority">
                          {item.priority === "critical"
                            ? "HIGH PRIORITY"
                            : item.priority === "serious"
                            ? "IMPORTANT"
                            : item.priority ===
                              "success"
                            ? "COMPLETE"
                            : "RECOMMENDED"}
                        </span>

                        <h4>{item.title}</h4>

                        <p>{item.text}</p>
                      </div>

                      <span className="recommendation-arrow">
                        →
                      </span>
                    </div>
                  )
                )}
              </div>

              {result.violations.length > 0 && (
                <div className="quick-win">
                  <div className="quick-win-icon">
                    ✦
                  </div>

                  <div>
                    <span>QUICK WIN</span>

                    <h4>
                      {result.violations[0].help ||
                        "Review your first accessibility issue"}
                    </h4>

                    <p>
                      Start with the highest-impact
                      issue. Addressing critical and
                      serious findings first usually
                      provides the greatest benefit.
                    </p>
                  </div>

                  <button
                    onClick={() =>
                      scrollTo("issues")
                    }
                  >
                    View Issues →
                  </button>
                </div>
              )}
            </section>

            <section
              className="issues-section"
              id="issues"
            >
              <div className="section-title-row">
                <div>
                  <span className="card-label">
                    ACCESSIBILITY FINDINGS
                  </span>

                  <h3>Severity breakdown</h3>

                  <p>
                    Explore, filter and inspect every
                    detected accessibility violation.
                  </p>
                </div>

                <span className="issue-total">
                  {result.violations.length} total
                </span>
              </div>

              <div className="severity-grid">
                {[
                  [
                    "critical",
                    "Critical",
                    severity.critical,
                  ],
                  [
                    "serious",
                    "Serious",
                    severity.serious,
                  ],
                  [
                    "moderate",
                    "Moderate",
                    severity.moderate,
                  ],
                  [
                    "minor",
                    "Minor",
                    severity.minor,
                  ],
                ].map(
                  ([key, label, count]) => (
                    <button
                      key={key}
                      className={`severity-card ${key} ${
                        severityFilter === key
                          ? "selected"
                          : ""
                      }`}
                      onClick={() =>
                        setSeverityFilter(
                          severityFilter === key
                            ? "all"
                            : key
                        )
                      }
                    >
                      <div className="severity-card-top">
                        <span>{label}</span>
                        <i></i>
                      </div>

                      <strong>{count}</strong>

                      <small>
                        {count === 1
                          ? "issue"
                          : "issues"}
                      </small>
                    </button>
                  )
                )}
              </div>

              <div className="filter-bar">
                <div className="search-wrapper">
                  <span>⌕</span>

                  <input
                    value={searchTerm}
                    onChange={(e) =>
                      setSearchTerm(
                        e.target.value
                      )
                    }
                    placeholder="Search issues, rules or descriptions..."
                  />
                </div>

                <select
                  value={sortOrder}
                  onChange={(e) =>
                    setSortOrder(
                      e.target.value
                    )
                  }
                >
                  <option value="severity">
                    Sort by severity
                  </option>

                  <option value="name">
                    Sort by name
                  </option>

                  <option value="id">
                    Sort by rule ID
                  </option>
                </select>

                <button
                  className={
                    severityFilter === "all"
                      ? "filter-all active"
                      : "filter-all"
                  }
                  onClick={() =>
                    setSeverityFilter("all")
                  }
                >
                  All findings
                </button>
              </div>

              <div className="issues-list">
                {filteredViolations.length === 0 ? (
                  <div className="empty-results">
                    <div className="empty-check">
                      ✓
                    </div>

                    <h3>
                      {result.violations.length === 0
                        ? "No automated violations detected"
                        : "No matching issues"}
                    </h3>

                    <p>
                      {result.violations.length === 0
                        ? "This page passed all detected automated accessibility checks."
                        : "Try changing the severity filter or search term."}
                    </p>
                  </div>
                ) : (
                  filteredViolations.map(
                    (violation, index) => {
                      const issueKey = `${violation.id}-${index}`;

                      const expanded =
                        expandedIssues[issueKey];

                      return (
                        <article
                          className={`issue-card ${
                            expanded
                              ? "expanded"
                              : ""
                          }`}
                          key={issueKey}
                        >
                          <div className="issue-main">
                            <div className="issue-index">
                              {String(
                                index + 1
                              ).padStart(2, "0")}
                            </div>

                            <div className="issue-body">
                              <div className="issue-top">
                                <div className="issue-heading">
                                  <span
                                    className={`impact-badge ${
                                      violation.impact ||
                                      "unknown"
                                    }`}
                                  >
                                    {violation.impact ||
                                      "unknown"}
                                  </span>

                                  <h4>
                                    {violation.help ||
                                      "Accessibility issue"}
                                  </h4>

                                  <code>
                                    {violation.id}
                                  </code>
                                </div>

                                <button
                                  className="expand-button"
                                  onClick={() =>
                                    toggleIssue(
                                      issueKey
                                    )
                                  }
                                >
                                  {expanded
                                    ? "Hide details ↑"
                                    : "View details ↓"}
                                </button>
                              </div>

                              <p className="issue-description">
                                {violation.description}
                              </p>

                              <div className="issue-actions">
                                {violation.helpUrl && (
                                  <a
                                    href={
                                      violation.helpUrl
                                    }
                                    target="_blank"
                                    rel="noreferrer"
                                  >
                                    Fix guidance ↗
                                  </a>
                                )}

                                <button
                                  onClick={() =>
                                    copyText(
                                      (
                                        violation.nodes ||
                                        []
                                      )
                                        .map(
                                          (node) =>
                                            node.html
                                        )
                                        .join("\n")
                                    )
                                  }
                                >
                                  ⧉ Copy HTML
                                </button>
                              </div>

                              {expanded && (
                                <div className="issue-details">
                                  <div className="details-grid">
                                    <div className="why-box detail-box">
                                      <span>
                                        WHY THIS MATTERS
                                      </span>

                                      <p>
                                        This accessibility
                                        issue may prevent
                                        some users from
                                        effectively
                                        interacting with
                                        or understanding
                                        this part of the
                                        page.
                                      </p>
                                    </div>

                                    <div className="fix-box detail-box">
                                      <span>
                                        RECOMMENDED APPROACH
                                      </span>

                                      <p>
                                        {getRecommendation(
                                          violation
                                        )}
                                      </p>
                                    </div>
                                  </div>

                                  {violation.tags?.length >
                                    0 && (
                                    <div className="tags-box">
                                      <span>
                                        WCAG / AXE TAGS
                                      </span>

                                      <div>
                                        {violation.tags.map(
                                          (tag) => (
                                            <span
                                              className="tag"
                                              key={tag}
                                            >
                                              {tag}
                                            </span>
                                          )
                                        )}
                                      </div>
                                    </div>
                                  )}

                                  <div className="nodes-box">
                                    <div className="nodes-header">
                                      <div>
                                        <span>
                                          AFFECTED ELEMENTS
                                        </span>

                                        <small>
                                          DOM elements
                                          identified by
                                          axe-core
                                        </small>
                                      </div>

                                      <strong>
                                        {violation.nodes
                                          ?.length ||
                                          0}
                                      </strong>
                                    </div>

                                    {(
                                      violation.nodes ||
                                      []
                                    ).map(
                                      (
                                        node,
                                        nodeIndex
                                      ) => (
                                        <div
                                          className="node-card"
                                          key={
                                            nodeIndex
                                          }
                                        >
                                          <div className="node-number">
                                            ELEMENT #
                                            {nodeIndex +
                                              1}
                                          </div>

                                          <pre>
                                            {node.html ||
                                              "HTML unavailable"}
                                          </pre>

                                          <div className="target">
                                            <strong>
                                              Target:
                                            </strong>{" "}
                                            {Array.isArray(
                                              node.target
                                            )
                                              ? node.target.join(
                                                  ", "
                                                )
                                              : node.target ||
                                                "Not available"}
                                          </div>

                                          {node.failureSummary && (
                                            <div className="failure-summary">
                                              <strong>
                                                Failure
                                                summary
                                              </strong>

                                              <p>
                                                {
                                                  node.failureSummary
                                                }
                                              </p>
                                            </div>
                                          )}
                                        </div>
                                      )
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        </article>
                      );
                    }
                  )
                )}
              </div>
            </section>

            {Object.keys(categories).length > 0 && (
              <section className="categories-section">
                <div className="section-title-row">
                  <div>
                    <span className="card-label">
                      STANDARDS
                    </span>

                    <h3>WCAG coverage</h3>

                    <p>
                      Standards associated with detected
                      accessibility findings.
                    </p>
                  </div>
                </div>

                <div className="category-list">
                  {Object.entries(categories)
                    .sort(
                      (a, b) => b[1] - a[1]
                    )
                    .map(([tag, count]) => (
                      <div
                        className="category-row"
                        key={tag}
                      >
                        <div className="category-info">
                          <strong>{tag}</strong>

                          <span>
                            {count}{" "}
                            {count === 1
                              ? "issue"
                              : "issues"}
                          </span>
                        </div>

                        <div className="category-bar">
                          <div
                            style={{
                              width: `${Math.min(
                                count * 15,
                                100
                              )}%`,
                            }}
                          ></div>
                        </div>
                      </div>
                    ))}
                </div>
              </section>
            )}
          </section>
        )}

        {history.length > 0 && (
          <section
            className="history-section"
            id="history"
          >
            <div className="section-title-row">
              <div>
                <span className="card-label">
                  SCAN HISTORY
                </span>

                <h3>Recent analyses</h3>

                <p>
                  Previous scans are stored locally
                  in this browser.
                </p>
              </div>

              <button
                className="danger-text-button"
                onClick={clearHistory}
              >
                Clear history
              </button>
            </div>

            <div className="history-list">
              {history.map((item) => (
                <div
                  className="history-row"
                  key={item.id}
                >
                  <div
                    className={`history-status ${
                      item.score >= 90
                        ? "excellent"
                        : item.score >= 70
                        ? "good"
                        : "poor"
                    }`}
                  >
                    {item.score >= 90
                      ? "✓"
                      : item.score >= 70
                      ? "!"
                      : "×"}
                  </div>

                  <button
                    className="history-content"
                    onClick={() => {
                      setUrl(item.url);
                      scanWebsite(item.url);
                    }}
                  >
                    <strong>
                      {item.title || item.url}
                    </strong>

                    <span>{item.url}</span>

                    <small>{item.date}</small>
                  </button>

                  <div className="history-score">
                    <strong>{item.score}</strong>
                    <span>/100</span>
                  </div>

                  <div className="history-issue-count">
                    <strong>
                      {item.violations}
                    </strong>
                    <span>issues</span>
                  </div>

                  <button
                    className="delete-history"
                    title="Delete scan"
                    onClick={() =>
                      deleteHistoryItem(item.id)
                    }
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {!result && !loading && (
          <section className="feature-section">
            <div className="section-title-row centered">
              <div>
                <span className="card-label">
                  ACCESSLENS PLATFORM
                </span>

                <h3>
                  Accessibility intelligence
                  for modern teams
                </h3>

                <p>
                  Discover, understand, prioritize
                  and remediate accessibility issues
                  from a single engineering dashboard.
                </p>
              </div>
            </div>

            <div className="feature-grid">
              <div className="feature-card">
                <div className="feature-icon">
                  ◈
                </div>

                <span className="feature-number">
                  01
                </span>

                <h4>
                  Automated WCAG Analysis
                </h4>

                <p>
                  Run automated accessibility checks
                  using the axe-core engine through a
                  real browser environment.
                </p>

                <span className="feature-link">
                  Automated analysis →
                </span>
              </div>

              <div className="feature-card">
                <div className="feature-icon">
                  ◎
                </div>

                <span className="feature-number">
                  02
                </span>

                <h4>
                  Accessibility Intelligence
                </h4>

                <p>
                  Convert raw accessibility findings
                  into scores, severity signals and
                  prioritized remediation guidance.
                </p>

                <span className="feature-link">
                  Prioritized insights →
                </span>
              </div>

              <div className="feature-card">
                <div className="feature-icon">
                  ◇
                </div>

                <span className="feature-number">
                  03
                </span>

                <h4>
                  Developer Remediation
                </h4>

                <p>
                  Inspect affected DOM elements,
                  selectors, failure summaries and
                  practical approaches for fixing them.
                </p>

                <span className="feature-link">
                  Inspect findings →
                </span>
              </div>

              <div className="feature-card">
                <div className="feature-icon">
                  ↗
                </div>

                <span className="feature-number">
                  04
                </span>

                <h4>
                  Engineering Reports
                </h4>

                <p>
                  Export structured JSON and CSV
                  reports, copy findings and maintain
                  a local history of previous scans.
                </p>

                <span className="feature-link">
                  Export reports →
                </span>
              </div>
            </div>

            <div className="architecture-banner">
              <div>
                <span className="card-label">
                  SYSTEM ARCHITECTURE
                </span>

                <h3>
                  From URL to actionable insight
                </h3>
              </div>

              <div className="architecture-flow">
                <div>
                  <b>01</b>
                  <strong>URL</strong>
                  <small>Website input</small>
                </div>

                <span>→</span>

                <div>
                  <b>02</b>
                  <strong>PLAYWRIGHT</strong>
                  <small>Browser execution</small>
                </div>

                <span>→</span>

                <div>
                  <b>03</b>
                  <strong>AXE-CORE</strong>
                  <small>WCAG analysis</small>
                </div>

                <span>→</span>

                <div>
                  <b>04</b>
                  <strong>ACCESSLENS</strong>
                  <small>Insights + reports</small>
                </div>
              </div>
            </div>
          </section>
        )}
      </main>

      <footer className="footer">
        <div className="footer-inner">
          <div className="footer-brand">
            <div className="footer-logo">A</div>

            <div>
              <strong>AccessLens</strong>
              <span>
                Automated Web Accessibility
                Intelligence
              </span>
            </div>
          </div>

          <div className="footer-stack">
            <span>REACT</span>
            <span>FASTAPI</span>
            <span>PLAYWRIGHT</span>
            <span>AXE-CORE</span>
          </div>

          <div className="footer-note">
            Automated analysis should complement
            manual accessibility testing.
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;