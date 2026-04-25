import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth, API } from "../context/AuthContext";
import toast from "react-hot-toast";
import { ChevronLeft, Save, Plus, X, LogOut } from "lucide-react";

export default function Settings() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState({
    priority_rules: "",
    categories: [],
  });
  const [newCategory, setNewCategory] = useState("");

  const token = localStorage.getItem("token");

  useEffect(() => {
    if (!token) return;
    fetch(`${API}/settings/`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.ok && res.json())
      .then((data) => data && setSettings(data))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, [token]);

  const handleSave = async () => {
    if (!token) return;
    setSaving(true);
    try {
      await fetch(`${API}/settings/`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(settings),
      });
      toast.success("Settings saved");
    } catch (err) {
      toast.error("Save failed");
    } finally {
      setSaving(false);
    }
  };

  const addCategory = () => {
    const value = newCategory.trim();
    if (!value || settings.categories.includes(value)) return;
    setSettings((prev) => ({ ...prev, categories: [...prev.categories, value] }));
    setNewCategory("");
  };

  const removeCategory = (cat) => {
    setSettings((prev) => ({
      ...prev,
      categories: prev.categories.filter((c) => c !== cat),
    }));
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-5 h-5 border-2 border-gray-300 border-t-gray-900 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white p-6">
      <div className="max-w-2xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <button
            onClick={() => navigate("/dashboard")}
            className="p-2 rounded-lg hover:bg-gray-100"
          >
            <ChevronLeft size={20} />
          </button>

          <div className="flex items-center gap-3">
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-4 py-2 bg-gray-900 text-white rounded-lg flex items-center gap-2 text-sm font-semibold disabled:opacity-50 hover:bg-gray-800 transition-colors"
            >
              <Save size={16} />
              {saving ? "Saving…" : "Save"}
            </button>

            <button
              onClick={logout}
              className="p-2 text-gray-500 hover:text-red-600 transition-colors"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>

        {/* Priority Rules */}
        <section className="space-y-2">
          <h2 className="text-lg font-semibold">Priority Rules</h2>
          <textarea
            className="w-full h-32 p-3 border border-gray-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-gray-900/10 resize-none"
            placeholder="Describe what should be treated as high priority…"
            value={settings.priority_rules}
            onChange={(e) =>
              setSettings((prev) => ({
                ...prev,
                priority_rules: e.target.value,
              }))
            }
          />
        </section>

        {/* Categories */}
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Categories</h2>

          <div className="flex flex-wrap gap-2">
            {settings.categories.map((cat) => (
              <div
                key={cat}
                className="flex items-center gap-1.5 px-3 py-1 text-xs bg-gray-100 rounded-lg"
              >
                {cat}
                <button onClick={() => removeCategory(cat)} className="text-gray-500 hover:text-red-500">
                  <X size={14} />
                </button>
              </div>
            ))}
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-gray-900/10"
              placeholder="New category"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addCategory()}
            />
            <button
              onClick={addCategory}
              className="px-3 border border-gray-200 rounded-lg hover:bg-gray-50"
            >
              <Plus size={18} />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
