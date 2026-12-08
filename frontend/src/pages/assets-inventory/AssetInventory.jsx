
import { useEffect, useMemo, useState } from "react";
import {
  Package,
  Laptop,
  CheckCircle,
  AlertTriangle,
  Wrench,
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  ArrowDownToLine,
  ArrowUpFromLine,
  History,
} from "lucide-react";
import "./AssetInventory.css";

// Start with empty records
const initialAssets = [];
const initialInventory = [];
const initialTransactions = [];

function readStorage(key, fallback) {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch {
    return fallback;
  }
}

// Clear old sample data only once
const cleanupKey = "payflow_asset_inventory_sample_data_cleared";

if (!localStorage.getItem(cleanupKey)) {
  localStorage.removeItem("payflow_assets");
  localStorage.removeItem("payflow_inventory");
  localStorage.removeItem("payflow_asset_transactions");

  localStorage.setItem(cleanupKey, "true");
}

export default function AssetInventory() {
  const [activeTab, setActiveTab] = useState("Assets");

  const [assets, setAssets] = useState(() =>
    readStorage("payflow_assets", initialAssets)
  );

  const [inventory, setInventory] = useState(() =>
    readStorage("payflow_inventory", initialInventory)
  );

  const [transactions, setTransactions] = useState(() =>
    readStorage("payflow_asset_transactions", initialTransactions)
  );

  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const emptyAsset = {
    name: "",
    category: "Laptop",
    assignedTo: "",
    department: "",
    purchaseDate: "",
    condition: "Good",
    status: "Available",
  };

  const [form, setForm] = useState(emptyAsset);

  // Save assets
  useEffect(() => {
    localStorage.setItem("payflow_assets", JSON.stringify(assets));
  }, [assets]);

  // Save inventory
  useEffect(() => {
    localStorage.setItem("payflow_inventory", JSON.stringify(inventory));
  }, [inventory]);

  // Save transactions
  useEffect(() => {
    localStorage.setItem(
      "payflow_asset_transactions",
      JSON.stringify(transactions)
    );
  }, [transactions]);

  // Summary calculations
  const summary = useMemo(
    () => ({
      totalAssets: assets.length,
      assigned: assets.filter((a) => a.status === "Assigned").length,
      available: assets.filter((a) => a.status === "Available").length,
      inventoryItems: inventory.reduce(
        (sum, item) => sum + Number(item.quantity || 0),
        0
      ),
      lowStock: inventory.filter(
        (i) => i.quantity <= i.minimum
      ).length,
      maintenance: assets.filter(
        (a) => a.status === "Maintenance"
      ).length,
    }),
    [assets, inventory]
  );

  // Search assets
  const filteredAssets = assets.filter((asset) =>
    `${asset.id} ${asset.name} ${asset.assignedTo} ${asset.department}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  // Search inventory
  const filteredInventory = inventory.filter((item) =>
    `${item.id} ${item.name} ${item.category}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  // Add transaction history
  function addTransaction(action, itemName, details) {
    setTransactions((previous) => [
      {
        id: `TR${Date.now()}`,
        action,
        itemName,
        details,
        date: new Date().toLocaleString(),
      },
      ...previous,
    ]);
  }

  // Open add asset form
  function openAddForm() {
    setEditingId(null);
    setForm({ ...emptyAsset });
    setShowForm(true);
  }

  // Open edit asset form
  function openEditForm(asset) {
    setEditingId(asset.id);

    setForm({
      name: asset.name,
      category: asset.category,
      assignedTo: asset.assignedTo === "-" ? "" : asset.assignedTo,
      department: asset.department === "-" ? "" : asset.department,
      purchaseDate: asset.purchaseDate,
      condition: asset.condition,
      status: asset.status,
    });

    setShowForm(true);
  }

  // Save asset
  function saveAsset(e) {
    e.preventDefault();

    if (!form.name.trim()) {
      alert("Please enter the asset name.");
      return;
    }

    if (editingId) {
      setAssets((previous) =>
        previous.map((asset) =>
          asset.id === editingId
            ? {
                ...asset,
                ...form,
                assignedTo: form.assignedTo || "-",
                department: form.department || "-",
              }
            : asset
        )
      );

      addTransaction(
        "Updated",
        form.name,
        "Asset details updated"
      );
    } else {
      const newAsset = {
        id: `AST${String(Date.now()).slice(-5)}`,
        ...form,
        assignedTo: form.assignedTo || "-",
        department: form.department || "-",
      };

      setAssets((previous) => [newAsset, ...previous]);

      addTransaction(
        "Added",
        form.name,
        "New asset registered"
      );
    }

    setShowForm(false);
    setForm({ ...emptyAsset });
    setEditingId(null);
  }

  // Delete asset
  function deleteAsset(asset) {
    if (!window.confirm(`Delete ${asset.name}?`)) return;

    setAssets((previous) =>
      previous.filter((item) => item.id !== asset.id)
    );

    addTransaction(
      "Deleted",
      asset.name,
      "Asset removed from register"
    );
  }

  // Change inventory stock
  function changeStock(item, amount) {
    const nextQuantity = item.quantity + amount;

    if (nextQuantity < 0) {
      alert("Insufficient stock.");
      return;
    }

    setInventory((previous) =>
      previous.map((i) =>
        i.id === item.id
          ? { ...i, quantity: nextQuantity }
          : i
      )
    );

    addTransaction(
      amount > 0 ? "Stock In" : "Stock Out",
      item.name,
      `${Math.abs(amount)} units`
    );
  }

  return (
    <div className="asset-page">

      {/* Page Heading */}
      <div className="asset-heading">
        <div>
          <h1>Asset & Inventory Management</h1>
          <p>
            Manage company assets, inventory and stock transactions
          </p>
        </div>

        {/* Only one Add Asset button */}
        <button
          className="asset-primary-btn"
          onClick={openAddForm}
        >
          <Plus size={18} />
          Add Asset
        </button>
      </div>

      {/* Summary Cards */}
      <div className="asset-summary-grid">
        <SummaryCard
          title="Total Assets"
          value={summary.totalAssets}
          icon={<Package />}
        />

        <SummaryCard
          title="Assigned Assets"
          value={summary.assigned}
          icon={<Laptop />}
        />

        <SummaryCard
          title="Available Assets"
          value={summary.available}
          icon={<CheckCircle />}
        />

        <SummaryCard
          title="Inventory Items"
          value={summary.inventoryItems}
          icon={<Package />}
        />

        <SummaryCard
          title="Low Stock Items"
          value={summary.lowStock}
          icon={<AlertTriangle />}
        />

        <SummaryCard
          title="Maintenance"
          value={summary.maintenance}
          icon={<Wrench />}
        />
      </div>

      {/* Main Content */}
      <div className="asset-content-card">

        {/* Tabs and Search */}
        <div className="asset-toolbar">
          <div className="asset-tabs">
            <button
              className={activeTab === "Assets" ? "active" : ""}
              onClick={() => {
                setActiveTab("Assets");
                setSearch("");
              }}
            >
              <Laptop size={17} />
              Assets
            </button>

            <button
              className={activeTab === "Inventory" ? "active" : ""}
              onClick={() => {
                setActiveTab("Inventory");
                setSearch("");
              }}
            >
              <Package size={17} />
              Inventory
            </button>

            <button
              className={activeTab === "Transactions" ? "active" : ""}
              onClick={() => {
                setActiveTab("Transactions");
                setSearch("");
              }}
            >
              <History size={17} />
              Transaction History
            </button>
          </div>

          <div className="asset-search">
            <Search size={17} />

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search..."
            />
          </div>
        </div>

        {/* Assets Tab */}
        {activeTab === "Assets" && (
          <div className="asset-table-wrap">

            <div className="asset-section-heading">
              <div>
                <h2>Asset Register</h2>
                <p>View and manage all company assets</p>
              </div>
            </div>

            <table className="asset-table">
              <thead>
                <tr>
                  <th>Asset ID</th>
                  <th>Asset Name</th>
                  <th>Category</th>
                  <th>Assigned To</th>
                  <th>Department</th>
                  <th>Purchase Date</th>
                  <th>Condition</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredAssets.map((asset) => (
                  <tr key={asset.id}>
                    <td>{asset.id}</td>

                    <td className="asset-name-cell">
                      {asset.name}
                    </td>

                    <td>{asset.category}</td>
                    <td>{asset.assignedTo}</td>
                    <td>{asset.department}</td>
                    <td>{asset.purchaseDate || "-"}</td>
                    <td>{asset.condition}</td>

                    <td>
                      <span
                        className={`asset-status ${asset.status.toLowerCase()}`}
                      >
                        {asset.status}
                      </span>
                    </td>

                    <td>
                      <div className="asset-actions">
                        <button
                          title="Edit"
                          onClick={() => openEditForm(asset)}
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          title="Delete"
                          onClick={() => deleteAsset(asset)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {filteredAssets.length === 0 && (
                  <tr>
                    <td colSpan="9" className="asset-empty">
                      No assets found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Inventory Tab */}
        {activeTab === "Inventory" && (
          <div className="asset-table-wrap">

            <div className="asset-section-heading">
              <div>
                <h2>Inventory Register</h2>
                <p>
                  Manage available stock and monitor low-stock items
                </p>
              </div>
            </div>

            <table className="asset-table">
              <thead>
                <tr>
                  <th>Item ID</th>
                  <th>Item Name</th>
                  <th>Category</th>
                  <th>Available Stock</th>
                  <th>Minimum Stock</th>
                  <th>Supplier</th>
                  <th>Stock Status</th>
                  <th>Stock Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredInventory.map((item) => (
                  <tr key={item.id}>
                    <td>{item.id}</td>

                    <td className="asset-name-cell">
                      {item.name}
                    </td>

                    <td>{item.category}</td>
                    <td>{item.quantity}</td>
                    <td>{item.minimum}</td>
                    <td>{item.supplier}</td>

                    <td>
                      <span
                        className={`asset-status ${
                          item.quantity <= item.minimum
                            ? "maintenance"
                            : "available"
                        }`}
                      >
                        {item.quantity <= item.minimum
                          ? "Low Stock"
                          : "In Stock"}
                      </span>
                    </td>

                    <td>
                      <div className="asset-actions">
                        <button
                          title="Stock In"
                          onClick={() => changeStock(item, 1)}
                        >
                          <ArrowDownToLine size={16} />
                        </button>

                        <button
                          title="Stock Out"
                          onClick={() => changeStock(item, -1)}
                        >
                          <ArrowUpFromLine size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {filteredInventory.length === 0 && (
                  <tr>
                    <td colSpan="8" className="asset-empty">
                      No inventory items found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Transaction History Tab */}
        {activeTab === "Transactions" && (
          <div className="asset-table-wrap">

            <div className="asset-section-heading">
              <div>
                <h2>Transaction History</h2>
                <p>
                  Track asset changes and inventory stock movements
                </p>
              </div>
            </div>

            <table className="asset-table">
              <thead>
                <tr>
                  <th>Transaction ID</th>
                  <th>Action</th>
                  <th>Item Name</th>
                  <th>Details</th>
                  <th>Date & Time</th>
                </tr>
              </thead>

              <tbody>
                {transactions.map((item) => (
                  <tr key={item.id}>
                    <td>{item.id}</td>
                    <td>{item.action}</td>

                    <td className="asset-name-cell">
                      {item.itemName}
                    </td>

                    <td>{item.details}</td>
                    <td>{item.date}</td>
                  </tr>
                ))}

                {transactions.length === 0 && (
                  <tr>
                    <td colSpan="5" className="asset-empty">
                      No transactions yet. Your actions will appear here.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add/Edit Asset Modal */}
      {showForm && (
        <div className="asset-modal-backdrop">

          <form
            className="asset-modal"
            onSubmit={saveAsset}
          >
            <div className="asset-modal-heading">
              <div>
                <h2>
                  {editingId ? "Edit Asset" : "Add New Asset"}
                </h2>

                <p>Enter the asset information below</p>
              </div>

              <button
                type="button"
                onClick={() => setShowForm(false)}
              >
                <X size={20} />
              </button>
            </div>

            <label>Asset Name *</label>
            <input
              required
              value={form.name}
              onChange={(e) =>
                setForm({ ...form, name: e.target.value })
              }
              placeholder="Enter asset name"
            />

            <label>Category</label>
            <select
              value={form.category}
              onChange={(e) =>
                setForm({ ...form, category: e.target.value })
              }
            >
              <option>Laptop</option>
              <option>Monitor</option>
              <option>Mobile</option>
              <option>Accessory</option>
              <option>Furniture</option>
              <option>Other</option>
            </select>

            <label>Assigned To</label>
            <input
              value={form.assignedTo}
              onChange={(e) =>
                setForm({ ...form, assignedTo: e.target.value })
              }
              placeholder="Employee name (optional)"
            />

            <label>Department</label>
            <input
              value={form.department}
              onChange={(e) =>
                setForm({ ...form, department: e.target.value })
              }
              placeholder="Department"
            />

            <label>Purchase Date</label>
            <input
              type="date"
              value={form.purchaseDate}
              onChange={(e) =>
                setForm({ ...form, purchaseDate: e.target.value })
              }
            />

            <label>Condition</label>
            <select
              value={form.condition}
              onChange={(e) =>
                setForm({ ...form, condition: e.target.value })
              }
            >
              <option>Good</option>
              <option>Needs Repair</option>
              <option>Damaged</option>
            </select>

            <label>Status</label>
            <select
              value={form.status}
              onChange={(e) =>
                setForm({ ...form, status: e.target.value })
              }
            >
              <option>Available</option>
              <option>Assigned</option>
              <option>Maintenance</option>
            </select>

            <div className="asset-modal-actions">
              <button
                type="button"
                className="asset-cancel-btn"
                onClick={() => setShowForm(false)}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="asset-primary-btn"
              >
                {editingId ? "Save Changes" : "Add Asset"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

// Summary Card Component
function SummaryCard({ title, value, icon }) {
  return (
    <div className="asset-summary-card">
      <div className="asset-summary-icon">
        {icon}
      </div>

      <p>{title}</p>
      <h2>{value}</h2>
    </div>
  );
}
