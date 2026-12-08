
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  CalendarCheck,
  CircleDollarSign,
  CalendarDays,
  UserPlus,
  Check,
} from "lucide-react";

import "./NotificationBell.css";

const sampleNotifications = [
  {
    id: 1,
    title: "New Leave Request",
    message: "Ravi Kumar applied for Sick Leave (2 days).",
    time: "10 minutes ago",
    type: "leave",
  },
  {
    id: 2,
    title: "Payroll Reminder",
    message: "December payroll processing is pending.",
    time: "30 minutes ago",
    type: "payroll",
  },
  {
    id: 3,
    title: "Upcoming Birthday",
    message: "Anitha S's birthday is tomorrow.",
    time: "1 hour ago",
    type: "birthday",
  },
  {
    id: 4,
    title: "New Employee Added",
    message: "Karthik M has been added to the employee list.",
    time: "2 hours ago",
    type: "employee",
  },
];

const icons = {
  leave: CalendarCheck,
  payroll: CircleDollarSign,
  birthday: CalendarDays,
  employee: UserPlus,
};

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem("payflow_notifications")
      ) || sampleNotifications;
    } catch {
      return sampleNotifications;
    }
  });

  const navigate = useNavigate();

  const unreadCount = items.filter(
    (item) => !item.read
  ).length;

  const markAllRead = () => {
    const updated = items.map((item) => ({
      ...item,
      read: true,
    }));

    setItems(updated);
    localStorage.setItem(
      "payflow_notifications",
      JSON.stringify(updated)
    );
  };

  const handleClick = (id) => {
    const updated = items.map((item) =>
      item.id === id ? { ...item, read: true } : item
    );

    setItems(updated);
    localStorage.setItem(
      "payflow_notifications",
      JSON.stringify(updated)
    );

    setOpen(false);
    navigate("/notifications");
  };

  return (
    <div className="notification-wrapper">
      <button
        className="notification-bell-button"
        onClick={() => setOpen(!open)}
        aria-label="Open notifications"
      >
        <Bell size={21} />

        {unreadCount > 0 && (
          <span className="notification-count">
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <>
          <div
            className="notification-overlay"
            onClick={() => setOpen(false)}
          />

          <div className="notification-dropdown">
            <div className="notification-header">
              <div>
                <h3>Notifications</h3>
                <span>{unreadCount} New</span>
              </div>

              <button
                className="mark-all-button"
                onClick={markAllRead}
              >
                <Check size={15} />
                Mark all as read
              </button>
            </div>

            <div className="notification-list">
              {items.length === 0 ? (
                <p className="notification-empty">
                  No notifications available.
                </p>
              ) : (
                items.map((item) => {
                  const Icon = icons[item.type] || Bell;

                  return (
                    <button
                      key={item.id}
                      className={`notification-item ${
                        item.read ? "read" : "unread"
                      }`}
                      onClick={() => handleClick(item.id)}
                    >
                      <div className={`notification-icon ${item.type}`}>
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
                onClick={() => {
                  setOpen(false);
                  navigate("/notifications");
                }}
              >
                View All Notifications
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
