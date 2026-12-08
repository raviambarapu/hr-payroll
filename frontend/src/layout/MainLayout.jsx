
import { useEffect, useState } from "react";

import {
  NavLink,
  Outlet,
  useNavigate,
  useLocation,
} from "react-router-dom";

import {
  LayoutDashboard,
  Users,
  UserPlus,
  Building2,
  CalendarCheck,
  CalendarDays,
  Clock,
  Wallet,
  FileText,
  FolderOpen,
  Package,
  ChartNoAxesCombined,
  Settings,
  LogOut,
  Search,
  X,
  LoaderCircle,
  ChevronDown,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  Bell,
  UserRound,
  SlidersHorizontal,
  CircleDollarSign,
  CheckCheck,
} from "lucide-react";

import api from "../services/api";
import "./MainLayout.css";


// ======================================
// SIDEBAR NAVIGATION
// ======================================

const links = [
  {
    to: "/",
    label: "Dashboard",
    Icon: LayoutDashboard,
    roles: ["all"],
  },
  {
    to: "/employees",
    label: "Employees",
    Icon: Users,
    roles: ["admin", "hr"],
  },
  {
    to: "/recruitment",
    label: "Recruitment",
    Icon: UserPlus,
    roles: ["admin", "hr"],
  },
  {
    to: "/departments",
    label: "Departments",
    Icon: Building2,
    roles: ["admin", "hr"],
  },
  {
    to: "/attendance",
    label: "Attendance",
    Icon: CalendarCheck,
    roles: ["all"],
  },
  {
    to: "/timesheet",
    label: "Timesheet",
    Icon: Clock,
    roles: ["admin", "hr"],
  },
  {
    to: "/leaves",
    label: "Leave Management",
    Icon: CalendarDays,
    roles: ["all"],
  },
  {
    to: "/payroll",
    label: "Payroll",
    Icon: Wallet,
    roles: ["admin", "hr"],
  },
  {
    to: "/payslips",
    label: "Payslips",
    Icon: FileText,
    roles: ["all"],
  },
  {
    to: "/documents",
    label: "Documents",
    Icon: FolderOpen,
    roles: ["admin", "hr"],
  },
  {
    to: "/assets-inventory",
    label: "Asset & Inventory",
    Icon: Package,
    roles: ["admin", "hr"],
  },
  {
    to: "/reports",
    label: "Reports",
    Icon: ChartNoAxesCombined,
    roles: ["admin", "hr"],
  },
  {
    to: "/settings",
    label: "Settings",
    Icon: Settings,
    roles: ["admin", "hr"],
  },
];


// ======================================
// SAMPLE NOTIFICATIONS
// ======================================

const initialNotifications = [
  {
    id: 1,
    title: "New Leave Request",
    message: "Ravi Kumar applied for Sick Leave (2 days).",
    type: "leave",
    time: "10 minutes ago",
    read: false,
  },
  {
    id: 2,
    title: "Payroll Reminder",
    message: "December payroll processing is pending.",
    type: "payroll",
    time: "30 minutes ago",
    read: false,
  },
  {
    id: 3,
    title: "Upcoming Birthday",
    message: "Anitha S's birthday is tomorrow.",
    type: "birthday",
    time: "1 hour ago",
    read: false,
  },
  {
    id: 4,
    title: "New Employee Added",
    message: "Karthik M has been added to the employee list.",
    type: "employee",
    time: "2 hours ago",
    read: false,
  },
];


// ======================================
// MAIN LAYOUT
// ======================================

export default function MainLayout() {
  const navigate = useNavigate();
  const location = useLocation();


  // ======================================
  // LOGGED-IN USER
  // ======================================

  const [user] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem("payflow_user") || "{}"
      );
    } catch {
      return {};
    }
  });

  const fullName =
    user.full_name ||
    user.name ||
    user.email ||
    "User";

  const userRole =
    user.role ||
    user.role_name ||
    user.designation ||
    "Account";

  const normalizedRole = String(userRole).toLowerCase();


  // ======================================
  // SIDEBAR STATES
  // ======================================

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);


  // ======================================
  // PROFILE DROPDOWN
  // ======================================

  const [profileOpen, setProfileOpen] = useState(false);


  // ======================================
  // NOTIFICATION STATES
  // ======================================

  const [notificationOpen, setNotificationOpen] = useState(false);

  const [notifications, setNotifications] = useState(() => {
    try {
      const saved = localStorage.getItem("payflow_notifications");

      return saved !== null
        ? JSON.parse(saved)
        : initialNotifications;
    } catch {
      return initialNotifications;
    }
  });

  const unreadCount = notifications.filter(
    (item) => !item.read
  ).length;


  // Save notifications in localStorage

  useEffect(() => {
    localStorage.setItem(
      "payflow_notifications",
      JSON.stringify(notifications)
    );
  }, [notifications]);


  // Mark one notification as read

  const markNotificationRead = (id) => {
    setNotifications((previous) =>
      previous.map((item) =>
        item.id === id
          ? { ...item, read: true }
          : item
      )
    );
  };


  // Mark all notifications as read

  const markAllNotificationsRead = () => {
    setNotifications((previous) =>
      previous.map((item) => ({
        ...item,
        read: true,
      }))
    );
  };


  // Open notification page

  const openNotificationsPage = () => {
    setNotificationOpen(false);
    navigate("/notifications");
  };


  // Click individual notification

  const handleNotificationClick = (id) => {
    markNotificationRead(id);
    setNotificationOpen(false);
    navigate("/notifications");
  };


  // ======================================
  // ROLE-BASED NAVIGATION
  // ======================================

  const isEmployee =
    normalizedRole === "employee" ||
    normalizedRole === "staff";

  const isAdminOrHR =
    normalizedRole.includes("admin") ||
    normalizedRole === "hr" ||
    normalizedRole.includes("human resource") ||
    normalizedRole.startsWith("hr ");

  const visibleLinks = links.filter((link) => {
    if (link.roles.includes("all")) {
      return true;
    }

    if (isEmployee) {
      return false;
    }

    if (isAdminOrHR) {
      return true;
    }

    return true;
  });


  // ======================================
  // GLOBAL SEARCH STATES
  // ======================================

  const [searchTerm, setSearchTerm] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [searchError, setSearchError] = useState("");


  // ======================================
  // GLOBAL SEARCH API
  // ======================================

  useEffect(() => {
    const query = searchTerm.trim();

    if (query.length < 2) {
      setSearchResults([]);
      setSearchError("");
      setSearchLoading(false);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setSearchLoading(true);
        setSearchError("");

        const response = await api.get("/search/global", {
          params: { q: query },
        });

        setSearchResults(
          response.data.results || []
        );

      } catch (error) {
        console.error("Global search error:", error);

        setSearchResults([]);

        setSearchError(
          error.response?.data?.detail ||
          "Unable to search. Please try again."
        );

      } finally {
        setSearchLoading(false);
      }
    }, 400);

    return () => clearTimeout(timer);

  }, [searchTerm]);


  // ======================================
  // CLOSE MENUS AFTER NAVIGATION
  // ======================================

  useEffect(() => {
    setMobileSidebarOpen(false);
    setProfileOpen(false);
    setNotificationOpen(false);
    setShowResults(false);
  }, [location.pathname]);


  // ======================================
  // SEARCH RESULT HANDLER
  // ======================================

  const handleSearchResult = (result) => {
    if (!result.path) return;

    navigate(result.path);

    setSearchTerm("");
    setSearchResults([]);
    setShowResults(false);
  };


  const handleSearchKeyDown = (event) => {
    if (event.key === "Escape") {
      setShowResults(false);
    }

    if (
      event.key === "Enter" &&
      searchResults.length > 0
    ) {
      handleSearchResult(searchResults[0]);
    }
  };


  const clearSearch = () => {
    setSearchTerm("");
    setSearchResults([]);
    setSearchError("");
  };


  // ======================================
  // LOGOUT
  // ======================================

  const handleLogout = () => {
    localStorage.removeItem("payflow_token");
    localStorage.removeItem("payflow_user");

    navigate("/login", { replace: true });
  };


  // ======================================
  // PROFILE SETTINGS
  // ======================================

  const openSettings = () => {
    setProfileOpen(false);
    navigate("/settings");
  };


  // ======================================
  // RENDER
  // ======================================

  return (
    <div
      className={[
        "app-shell",
        sidebarCollapsed ? "sidebar-collapsed" : "",
        mobileSidebarOpen ? "mobile-sidebar-open" : "",
      ].join(" ")}
    >

      {/* MOBILE OVERLAY */}

      {mobileSidebarOpen && (
        <button
          type="button"
          className="mobile-sidebar-overlay"
          aria-label="Close sidebar"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}


      {/* SIDEBAR */}

      <aside className="sidebar">

        {/* BRAND */}

        <div className="sidebar-brand-row">

          <div className="brand">
            <span className="brand-mark">P</span>

            <div className="brand-text">
              <strong>PayFlow</strong>
              <span>HR & Payroll</span>
            </div>
          </div>

          <button
            type="button"
            className="sidebar-collapse-button"
            onClick={() =>
              setSidebarCollapsed(!sidebarCollapsed)
            }
            title={
              sidebarCollapsed
                ? "Expand sidebar"
                : "Collapse sidebar"
            }
            aria-label={
              sidebarCollapsed
                ? "Expand sidebar"
                : "Collapse sidebar"
            }
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen size={19} />
            ) : (
              <PanelLeftClose size={19} />
            )}
          </button>

          <button
            type="button"
            className="sidebar-close-button"
            onClick={() => setMobileSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={20} />
          </button>

        </div>


        <p className="nav-caption">WORKSPACE</p>


        {/* SIDEBAR LINKS */}

        <nav className="sidebar-nav">

          {visibleLinks.map(({ to, label, Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              title={sidebarCollapsed ? label : ""}
              className={({ isActive }) =>
                isActive
                  ? "nav-link active"
                  : "nav-link"
              }
            >
              <Icon size={19} />

              <span className="nav-link-label">
                {label}
              </span>
            </NavLink>
          ))}

        </nav>


        {/* SIDEBAR FOOTER */}

        <div className="sidebar-footer">
          <span className="footer-title">
            PayFlow Workspace
          </span>

          <span className="footer-subtitle">
            HR & Payroll Management
          </span>
        </div>

      </aside>


      {/* MAIN AREA */}

      <main className="main-area">

        {/* TOPBAR */}

        <header className="topbar">

          <div className="topbar-left">

            <button
              type="button"
              className="mobile-menu-button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open sidebar"
            >
              <Menu size={22} />
            </button>

            <div className="topbar-title">
              <span className="eyebrow">
                PAYFLOW WORKSPACE
              </span>

              <strong>
                People Operations
              </strong>
            </div>

          </div>


          {/* GLOBAL SEARCH */}

          <div className="global-search">

            <div className="global-search-input">

              <Search size={19} />

              <input
                type="text"
                value={searchTerm}
                placeholder="Search employees, ID, email, payroll..."
                onChange={(event) => {
                  setSearchTerm(event.target.value);
                  setShowResults(true);
                }}
                onFocus={() => setShowResults(true)}
                onKeyDown={handleSearchKeyDown}
              />

              {searchLoading && (
                <LoaderCircle
                  size={18}
                  className="search-spinner"
                />
              )}

              {searchTerm && (
                <button
                  type="button"
                  className="search-clear"
                  onClick={clearSearch}
                  aria-label="Clear search"
                >
                  <X size={17} />
                </button>
              )}

            </div>


            {/* SEARCH RESULTS */}

            {showResults &&
              searchTerm.trim().length >= 2 && (
                <div className="global-search-dropdown">

                  <div className="search-dropdown-heading">
                    <span>Search Results</span>
                    <span>
                      {searchResults.length} found
                    </span>
                  </div>

                  {searchLoading && (
                    <div className="search-message">
                      Searching across PayFlow...
                    </div>
                  )}

                  {!searchLoading && searchError && (
                    <div className="search-message search-error">
                      {searchError}
                    </div>
                  )}

                  {!searchLoading &&
                    !searchError &&
                    searchResults.length === 0 && (
                      <div className="search-message">
                        No matching records found.
                      </div>
                    )}

                  {!searchLoading &&
                    searchResults.map((result, index) => (
                      <button
                        type="button"
                        className="global-search-result"
                        key={`${result.type}-${result.id}-${index}`}
                        onClick={() =>
                          handleSearchResult(result)
                        }
                      >
                        <div className="search-result-icon">
                          <Search size={16} />
                        </div>

                        <div className="search-result-details">
                          <strong>{result.title}</strong>
                          <span>{result.subtitle}</span>
                        </div>

                        <span className="search-result-type">
                          {result.type}
                        </span>
                      </button>
                    ))}

                  <div className="search-dropdown-footer">
                    Search across all available modules
                  </div>

                </div>
              )}

          </div>


          {/* TOPBAR ACTIONS */}

          <div className="topbar-actions">

            {/* NOTIFICATION BELL */}

            <div className="notification-wrapper">

              <button
                type="button"
                className="topbar-icon-button notification-trigger"
                title="Notifications"
                aria-label="Open notifications"
                aria-expanded={notificationOpen}
                onClick={() => {
                  setNotificationOpen(!notificationOpen);
                  setProfileOpen(false);
                  setShowResults(false);
                }}
              >
                <Bell size={19} />

                {unreadCount > 0 && (
                  <span className="notification-count">
                    {unreadCount}
                  </span>
                )}

              </button>


              {/* NOTIFICATION DROPDOWN */}

              {notificationOpen && (
                <>

                  <button
                    type="button"
                    className="notification-dismiss"
                    aria-label="Close notifications"
                    onClick={() => setNotificationOpen(false)}
                  />

                  <div className="notification-dropdown">

                    <div className="notification-header">

                      <div>
                        <h3>Notifications</h3>
                        <span>{unreadCount} New</span>
                      </div>

                      <button
                        type="button"
                        className="mark-all-button"
                        onClick={markAllNotificationsRead}
                        disabled={unreadCount === 0}
                      >
                        <CheckCheck size={15} />
                        Mark all as read
                      </button>

                    </div>


                    <div className="notification-list">

                      {notifications.length === 0 ? (
                        <p className="notification-empty">
                          No notifications available.
                        </p>
                      ) : (
                        notifications.map((item) => {

                          let Icon = Bell;

                          if (item.type === "leave") {
                            Icon = CalendarCheck;
                          } else if (item.type === "payroll") {
                            Icon = CircleDollarSign;
                          } else if (item.type === "birthday") {
                            Icon = CalendarDays;
                          } else if (item.type === "employee") {
                            Icon = UserPlus;
                          }

                          return (
                            <button
                              type="button"
                              key={item.id}
                              className={`notification-item ${
                                item.read ? "read" : "unread"
                              }`}
                              onClick={() =>
                                handleNotificationClick(item.id)
                              }
                            >

                              <div
                                className={`notification-item-icon ${item.type}`}
                              >
                                <Icon size={19} />
                              </div>

                              <div className="notification-content">
                                <strong>{item.title}</strong>
                                <p>{item.message}</p>
                                <small>{item.time}</small>
                              </div>

                              {!item.read && (
                                <span className="unread-dot" />
                              )}

                            </button>
                          );
                        })
                      )}

                    </div>


                    <div className="notification-footer">

                      <button
                        type="button"
                        onClick={openNotificationsPage}
                      >
                        View All Notifications
                      </button>

                    </div>

                  </div>

                </>
              )}

            </div>


            {/* PROFILE DROPDOWN */}

            <div className="profile-container">

              <button
                type="button"
                className="profile-trigger"
                onClick={() => {
                  setProfileOpen(!profileOpen);
                  setNotificationOpen(false);
                }}
                aria-expanded={profileOpen}
                aria-label="Open profile menu"
              >

                <div className="user-avatar">
                  <img
                    src="/rukmini-profile.jpg"
                    alt="Profile"
                    className="user-profile-image"
                  />
                </div>

                <div className="user-info">
                  <strong className="user-name">
                    {fullName}
                  </strong>

                  <span className="user-role">
                    {userRole}
                  </span>
                </div>

                <ChevronDown
                  size={16}
                  className={
                    profileOpen
                      ? "profile-chevron rotated"
                      : "profile-chevron"
                  }
                />

              </button>


              {/* PROFILE MENU */}

              {profileOpen && (
                <div className="profile-dropdown">

                  <div className="profile-dropdown-header">

                    <div className="user-avatar large">
                      <img
                        src="/rukmini-profile.jpg"
                        alt="Profile"
                        className="user-profile-image"
                      />
                    </div>

                    <div>
                      <strong>{fullName}</strong>
                      <span>{userRole}</span>
                    </div>

                  </div>

                  <div className="profile-dropdown-divider" />

                  <button
                    type="button"
                    className="profile-menu-item"
                    onClick={openSettings}
                  >
                    <UserRound size={17} />
                    <span>My Account</span>
                  </button>

                  <button
                    type="button"
                    className="profile-menu-item"
                    onClick={openSettings}
                  >
                    <SlidersHorizontal size={17} />
                    <span>Preferences</span>
                  </button>

                  <div className="profile-dropdown-divider" />

                  <button
                    type="button"
                    className="profile-menu-item logout-item"
                    onClick={handleLogout}
                  >
                    <LogOut size={17} />
                    <span>Logout</span>
                  </button>

                </div>
              )}

            </div>

          </div>

        </header>


        {/* PAGE CONTENT */}

        <section className="page-content">
          <Outlet />
        </section>

      </main>


      {/* SEARCH OUTSIDE CLICK */}

      {showResults && (
        <button
          type="button"
          className="search-overlay"
          aria-label="Close search results"
          onClick={() => setShowResults(false)}
        />
      )}

    </div>
  );
}
