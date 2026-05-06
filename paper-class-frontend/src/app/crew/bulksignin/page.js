"use client";

import { useState } from "react";
import Navbar from "@/components/Navbar";
import Sidebar from "@/components/Sidebar";
import { motion } from "framer-motion";
import { Upload, Users, AlertCircle, CheckCircle2, FileSpreadsheet } from "lucide-react";

const REQUIRED_HEADERS = ["name", "email", "password", "role"];
const ALLOWED_ROLES = ["crew", "tutor", "student"];

export default function BulkUserUploadPage() {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // ---------- CSV VALIDATION ----------
  const validateCSV = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = () => {
        const text = reader.result;
        const lines = text.trim().split("\n");

        if (lines.length < 2) {
          return reject("CSV must contain at least one data row");
        }

        const headers = lines[0]
          .split(",")
          .map((h) => h.trim().toLowerCase());

        for (const h of REQUIRED_HEADERS) {
          if (!headers.includes(h)) {
            return reject(`Missing required column: ${h}`);
          }
        }

        const rows = lines.slice(1);

        for (let i = 0; i < rows.length; i++) {
          const values = rows[i].split(",").map((v) => v.trim());

          if (values.length !== headers.length) {
            return reject(`Invalid column count at row ${i + 2}`);
          }

          const row = Object.fromEntries(
            headers.map((h, idx) => [h, values[idx]])
          );

          if (!ALLOWED_ROLES.includes(row.role)) {
            return reject(
              `Invalid role "${row.role}" at row ${i + 2}`
            );
          }

          if (!row.email || !row.password || !row.name) {
            return reject(`Empty required field at row ${i + 2}`);
          }
        }

        resolve();
      };

      reader.onerror = () => reject("Failed to read CSV file");
      reader.readAsText(file);
    });
  };

  // ---------- FILE SELECT ----------
  const handleFileChange = async (e) => {
    const selectedFile = e.target.files[0];
    setError("");
    setMessage("");
    setProgress(0);

    if (!selectedFile) return;

    if (!selectedFile.name.endsWith(".csv")) {
      setError("Only CSV files are allowed");
      return;
    }

    try {
      await validateCSV(selectedFile);
      setFile(selectedFile);
      setMessage("CSV validation successful ✔");
    } catch (err) {
      setFile(null);
      setError(err);
    }
  };

  // ---------- UPLOAD WITH PROGRESS ----------
  const handleUpload = () => {
    if (!file) {
      setError("Please select a valid CSV file");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    setLoading(true);
    setError("");
    setMessage("");

    const xhr = new XMLHttpRequest();
    xhr.open(
      "POST",
      `${process.env.NEXT_PUBLIC_BACKEND_API_URL}/api/auth/signup/bulk`,
      true
    );
    xhr.withCredentials = true;

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        const percent = Math.round(
          (event.loaded / event.total) * 100
        );
        setProgress(percent);
      }
    };

    xhr.onload = () => {
      setLoading(false);
      if (xhr.status >= 200 && xhr.status < 300) {
        const data = JSON.parse(xhr.responseText);
        setMessage(
          `Upload complete: ${data.summary.created} created, ${data.summary.skipped} skipped`
        );
        setFile(null);
      } else {
        setError("Upload failed");
      }
    };

    xhr.onerror = () => {
      setLoading(false);
      setError("Network error during upload");
    };

    xhr.send(formData);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200">
      <Navbar />
      <Sidebar />
      <main className="pt-20 pl-0 md:pl-64 pr-4 md:pr-8 pb-8 flex items-center justify-center min-h-[calc(100vh-80px)]">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-lg bg-slate-900/40 rounded-2xl shadow-xl border border-slate-800/60 p-8 backdrop-blur-sm"
        >
          <div className="flex items-center gap-3 mb-6 border-b border-slate-800/60 pb-6">
            <div className="p-3 bg-indigo-500/10 rounded-xl border border-indigo-500/20">
              <Users className="w-6 h-6 text-indigo-400" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">
                Bulk User Signup
              </h1>
              <p className="text-sm text-slate-400 mt-1">Upload a CSV file to register multiple users.</p>
            </div>
          </div>

          <div className="bg-slate-800/30 rounded-xl p-4 border border-slate-700/50 mb-6">
            <h3 className="text-sm font-medium text-slate-300 mb-2 flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-slate-400" /> Required Columns
            </h3>
            <code className="text-xs text-indigo-300 bg-indigo-500/10 px-3 py-1.5 rounded-lg border border-indigo-500/20 block font-mono">
              name, email, password, role
            </code>
            <p className="text-xs text-slate-500 mt-2">Roles: crew, tutor, student</p>
          </div>

          {error && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="mb-6 bg-rose-500/10 border border-rose-500/20 text-rose-400 px-4 py-3 rounded-xl flex items-start gap-3"
            >
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <p className="text-sm">{error}</p>
            </motion.div>
          )}

          {message && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="mb-6 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 px-4 py-3 rounded-xl flex items-start gap-3"
            >
              <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
              <p className="text-sm">{message}</p>
            </motion.div>
          )}

          <div className="mb-6">
            <label className="block w-full cursor-pointer">
              <div className="w-full flex flex-col items-center justify-center p-8 border-2 border-dashed border-slate-700 rounded-xl bg-slate-800/20 hover:bg-slate-800/40 hover:border-indigo-500/50 transition-colors group">
                <Upload className="w-8 h-8 text-slate-500 group-hover:text-indigo-400 mb-3 transition-colors" />
                <span className="text-sm text-slate-400 group-hover:text-slate-300 transition-colors">
                  {file ? file.name : "Click to select CSV file"}
                </span>
                <input
                  type="file"
                  accept=".csv"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>
            </label>
          </div>

          {loading && (
            <div className="mb-6">
              <div className="flex justify-between text-xs text-slate-400 mb-1.5">
                <span>Uploading...</span>
                <span>{progress}%</span>
              </div>
              <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden border border-slate-700">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${progress}%` }}
                  className="bg-indigo-500 h-full rounded-full relative"
                >
                  <div className="absolute top-0 bottom-0 left-0 right-0 bg-white/20 animate-pulse"></div>
                </motion.div>
              </div>
            </div>
          )}

          <button
            onClick={handleUpload}
            disabled={loading || !file}
            className="w-full bg-indigo-600 text-white py-3 rounded-xl hover:bg-indigo-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium shadow-lg shadow-indigo-500/20 flex items-center justify-center gap-2"
          >
            <Upload className="w-5 h-5" />
            {loading ? "Uploading..." : "Upload CSV"}
          </button>
        </motion.div>
      </main>
    </div>
  );
}
