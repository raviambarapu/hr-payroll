
import React, { useState, useEffect } from "react";
import {
  Bell,
  CalendarCheck,
  CircleDollarSign,
  CalendarDays,
  UserPlus,
  Check,
  Trash2,
} from "lucide-react";

import "./Notifications.css";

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

const notificationIcons = {
  leave: CalendarCheck,
  payroll: CircleDollarSign,
  birthday: CalendarDays,
  employee: UserPlus,
};

function Notification() {
  const [notifications, setNotifications] = useState(() => {
    try {
      const saved = localStorage.getItem("payflow_notifications");
      return saved ? JSON.parse(saved) : initialNotifications;
    } catch {
      return initialNotifications;
    }
  });

  const [activeFilter, setActiveFilter] = useState("All");

  useEffect(() => {
    localStorage.setItem(
      "payflow_notifications",
      JSON.stringify(notifications)
    );
  }, [notifications]);

  const unreadCount = notifications.filter(
    (item) => !item.read
  ).length;

  const filteredNotifications = notifications.filter((item) => {
    if (activeFilter === "Unread") return !item.read;
    if (activeFilter === "Read") return item.read;
    return true;
  });

  const markAsRead = (id) => {
    setNotifications((previous) =>
      previous.map((item) =>
        item.id === id ? { ...item, read: true } : item
      )
    );
  };

  const markAllAsRead = () => {
    setNotifications((previous) =>
      previous.map((item) => ({
        ...item,
        read: true,
      }))
    );
  };

  const deleteNotification = (id) => {
    setNotifications((previous) =>
      previous.filter((item) => item.id !== id)
    );
  };

  return (
    <div className="notification-page">

      {/* Page Header */}
      <div className="notification-page-header">
        <div>
          <h1>Notifications</h1>
          <p>
            Stay updated with your HR and payroll activities.
          </p>
        </div>

        <button
          className="notification-mark-all"
          onClick={markAllAsRead}
          disabled={unreadCount === 0}
        >
          <Check size={17} />
          Mark all as read
        </button>
      </div>

      {/* Summary Cards */}
      <div className="notification-summary">

        <div className="notification-summary-card">
          <div className="summary-icon total-icon">
            <Bell size={23} />
          </div>

          <div>
            <h2>{notifications.length}</h2>
            <p>Total Notifications</p>
          </div>
        </div>

        <div className="notification-summary-card">
          <div className="summary-icon unread-icon">
            <Bell size={23} />
          </div>

          <div>
            <h2>{unreadCount}</h2>
            <p>Unread Notifications</p>
          </div>
        </div>

      </div>

      {/* Notification List */}
      <div className="notification-container">

        <div className="notification-filter">
          {["All", "Unread", "Read"].map((filter) => (
            <button
              key={filter}
              className={
                activeFilter === filter ? "active" : ""
              }
              onClick={() => setActiveFilter(filter)}
            >
              {filter}
              {filter === "Unread" && ` (${unreadCount})`}
            </button>
          ))}
        </div>

        <div className="notification-list">

          {filteredNotifications.length === 0 ? (
            <div className="notification-empty">
              <Bell size={40} />
              <h3>No notifications found</h3>
              <p>You don't have any {activeFilter.toLowerCase()} notifications.</p>
            </div>
          ) : (
            filteredNotifications.map((item) => {
              const Icon = notificationIcons[item.type];

              return (
                <div
                  className={`notification-card ${
                    item.read ? "read" : "unread"
                  }`}
                  key={item.id}
                >
                  <div className={`notification-type-icon ${item.type}`}>
                    <Icon size={21} />
                  </div>

                  <div className="notification-details">
                    <h3>{item.title}</h3>
                    <p>{item.message}</p>
                    <span>{item.time}</span>
                  </div>

                  <div className="notification-actions">

                    {!item.read && (
                      <button
                        title="Mark as read"
                        onClick={() => markAsRead(item.id)}
                      >
                        <Check size={18} />
                      </button>
                    )}

                    <button
                      title="Delete notification"
                      onClick={() => deleteNotification(item.id)}
                    >
                      <Trash2 size={18} />
                    </button>

                  </div>
                </div>
              );
            })
          )}

        </div>
      </div>

    </div>
  );
}

export default Notification;
