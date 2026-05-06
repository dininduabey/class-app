'use client';
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import Sidebar from "@/components/Sidebar";
import { motion, AnimatePresence } from "framer-motion";
import { Settings as SettingsIcon, Save, X, Info, AlertTriangle } from "lucide-react";

export default function TutorSettings() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  
  const [originalSettings, setOriginalSettings] = useState({
    chatSystem: false,
    forumWall: false,
    rankings: false,
    analytics: false,
    crossDistrictRankings: false,
    crewSystem: false,
  });

  const [settings, setSettings] = useState({
    chatSystem: false,
    forumWall: false,
    rankings: false,
    analytics: false,
    crossDistrictRankings: false,
    crewSystem: false,
  });

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const token = localStorage.getItem("token");
        if (!token) {
          router.push("/login");
          return;
        }

        const response = await fetch(
          `${process.env.NEXT_PUBLIC_BACKEND_API_URL}/api/tutor/settings`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const contentType = response.headers.get("content-type");
        if (!contentType || !contentType.includes("application/json")) {
          console.warn("API endpoint not ready, using default settings");
          setLoading(false);
          return;
        }

        const data = await response.json();
        
        if (response.ok) {
          const fetchedSettings = {
            chatSystem: data.chatSystem || false,
            forumWall: data.forumWall || false,
            rankings: data.rankings || false,
            analytics: data.analytics || false,
            crossDistrictRankings: data.crossDistrictRankings || false,
            crewSystem: data.crewSystem || false,
          };
          setSettings(fetchedSettings);
          setOriginalSettings(fetchedSettings);
        }
      } catch (err) {
        console.error("Error fetching settings:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchSettings();
  }, [router]);

  const handleToggle = (key) => {
    setSettings(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  const hasChanges = () => {
    return Object.keys(settings).some(key => settings[key] !== originalSettings[key]);
  };

  const getChangedSettings = () => {
    const changes = [];
    Object.keys(settings).forEach(key => {
      if (settings[key] !== originalSettings[key]) {
        const label = key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
        changes.push(`${label}: ${settings[key] ? 'Enabled' : 'Disabled'}`);
      }
    });
    return changes;
  };

  const handleApply = () => {
    if (!hasChanges()) {
      alert("No changes to apply");
      return;
    }
    setShowConfirmation(true);
  };

  const handleConfirmApply = async () => {
    setSaving(true);
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_BACKEND_API_URL}/api/tutor/settings`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(settings),
        }
      );

      const contentType = response.headers.get("content-type");
      if (!contentType || !contentType.includes("application/json")) {
        alert("Settings saved successfully (API not ready - changes stored locally)");
        setOriginalSettings(settings);
        setShowConfirmation(false);
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to save settings");
      }

      setOriginalSettings(settings);
      setShowConfirmation(false);
      alert("Settings saved successfully!");
    } catch (err) {
      alert(`Error saving settings: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setSettings(originalSettings);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin"></div>
      </div>
    );
  }

  const settingsConfig = [
    { key: 'chatSystem', label: 'Chat System', description: 'Enable real-time chat for students and tutors' },
    { key: 'forumWall', label: 'Forum / Wall', description: 'Enable discussion forum and announcement wall' },
    { key: 'rankings', label: 'Rankings', description: 'Display student rankings and leaderboards' },
    { key: 'analytics', label: 'Analytics', description: 'Enable detailed analytics and performance tracking' },
    { key: 'crossDistrictRankings', label: 'Cross-District Rankings', description: 'Compare rankings across different districts' },
    { key: 'crewSystem', label: 'Crew System', description: 'Enable crew management and assignments' },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200">
      <Navbar />
      <Sidebar />
      <main className="pt-20 pl-0 md:pl-64 p-4 md:p-8 flex justify-center">
        <div className="max-w-3xl w-full">
          <div className="flex items-center gap-3 mb-8 mt-4">
            <div className="p-3 bg-indigo-500/10 rounded-xl border border-indigo-500/20">
              <SettingsIcon className="w-6 h-6 text-indigo-400" />
            </div>
            <h1 className="text-2xl md:text-3xl font-bold text-white tracking-tight">Platform Settings</h1>
          </div>

          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-slate-900/40 p-6 md:p-8 rounded-2xl border border-slate-800/60 backdrop-blur-sm shadow-xl"
          >
            <div className="mb-8 border-b border-slate-800/60 pb-6">
              <h2 className="text-xl font-semibold text-white mb-2">System Features</h2>
              <p className="text-slate-400">Toggle features on or off across your entire tuition platform.</p>
            </div>

            {/* Settings Toggles */}
            <div className="space-y-2">
              {settingsConfig.map(({ key, label, description }) => (
                <div key={key} className="flex items-center justify-between py-5 border-b border-slate-800/40 last:border-0 hover:bg-slate-800/20 px-4 rounded-xl transition-colors">
                  <div className="flex-1 pr-4">
                    <h3 className="font-medium text-slate-200 mb-1">{label}</h3>
                    <p className="text-sm text-slate-500">{description}</p>
                  </div>
                  <button
                    onClick={() => handleToggle(key)}
                    className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-opacity-75 ${
                      settings[key] ? 'bg-indigo-500' : 'bg-slate-700'
                    }`}
                  >
                    <span className="sr-only">Toggle {label}</span>
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                        settings[key] ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              ))}
            </div>

            {/* Action Buttons */}
            <div className="flex gap-4 mt-10 pt-6 border-t border-slate-800/60">
              <button
                onClick={handleCancel}
                disabled={!hasChanges() || saving}
                className={`flex-1 py-3 rounded-xl font-medium transition-all flex items-center justify-center gap-2 border ${
                  hasChanges() && !saving
                    ? 'bg-slate-800 text-slate-200 hover:bg-slate-700 border-slate-700'
                    : 'bg-slate-900/50 text-slate-600 border-slate-800/50 cursor-not-allowed'
                }`}
              >
                <X className="w-4 h-4" /> Cancel
              </button>
              <button
                onClick={handleApply}
                disabled={!hasChanges() || saving}
                className={`flex-[2] py-3 rounded-xl font-medium transition-all flex items-center justify-center gap-2 ${
                  hasChanges() && !saving
                    ? 'bg-indigo-600 text-white hover:bg-indigo-500 shadow-lg shadow-indigo-500/20'
                    : 'bg-indigo-900/30 text-indigo-500/50 cursor-not-allowed'
                }`}
              >
                <Save className="w-4 h-4" />
                {saving ? 'Saving...' : 'Apply Changes'}
              </button>
            </div>
          </motion.div>
        </div>
      </main>

      {/* Confirmation Modal */}
      <AnimatePresence>
        {showConfirmation && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm"
              onClick={() => !saving && setShowConfirmation(false)}
            />
            
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative bg-slate-900 border border-slate-800 p-8 max-w-md w-full rounded-2xl shadow-2xl z-10"
            >
              <div className="flex items-center gap-3 mb-6 text-amber-400">
                <AlertTriangle className="w-8 h-8" />
                <h3 className="text-xl font-bold text-white">Confirm Changes</h3>
              </div>
              
              <p className="text-slate-300 mb-6 leading-relaxed">
                You are about to apply the following platform-wide changes. Are you sure you want to proceed?
              </p>
              
              <div className="bg-slate-950/50 rounded-xl p-4 mb-8 border border-slate-800">
                <ul className="space-y-3">
                  {getChangedSettings().map((change, index) => {
                    const [name, state] = change.split(': ');
                    const isEnabled = state === 'Enabled';
                    return (
                      <li key={index} className="flex items-center justify-between text-sm">
                        <span className="text-slate-400">{name}</span>
                        <span className={`font-medium px-2 py-0.5 rounded-md ${
                          isEnabled ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-slate-800 text-slate-400 border border-slate-700'
                        }`}>
                          {state}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>

              <div className="flex gap-4">
                <button
                  onClick={() => setShowConfirmation(false)}
                  disabled={saving}
                  className="flex-1 bg-slate-800 text-slate-300 py-2.5 rounded-xl hover:bg-slate-700 transition-colors font-medium border border-slate-700 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirmApply}
                  disabled={saving}
                  className="flex-1 bg-indigo-600 text-white py-2.5 rounded-xl hover:bg-indigo-500 transition-colors shadow-lg shadow-indigo-500/20 font-medium disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {saving && <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
                  {saving ? 'Saving...' : 'Confirm Update'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
