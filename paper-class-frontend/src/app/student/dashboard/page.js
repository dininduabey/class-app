'use client';
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import Sidebar from "@/components/Sidebar";
import { motion } from "framer-motion";
import { 
  Building2, BookOpen, UserCircle2, 
  Trophy, Star, ChevronRight, Award
} from "lucide-react";

export default function StudentDashboard() {
  const router = useRouter();

  const [student, setStudent] = useState(null);
  const [classes, setClasses] = useState([]);
  const [rankings, setRankings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (typeof window === "undefined") return;

    const token = localStorage.getItem("token");

    if (!token) {
      router.push("/login");
      return;
    }

    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      setStudent({
        name: payload.name,
        display_class_id: payload.user_id,
        district_name: payload.district || "Platform Wide",
        email: payload.email,
        role: payload.role
      });
    } catch (err) {
      localStorage.removeItem("token");
      router.push("/login");
      return;
    }

    const fetchClasses = async () => {
      try {
        const baseUrl = process.env.NEXT_PUBLIC_BACKEND_API_URL || 'http://localhost:5000';

        const res = await fetch(`${baseUrl}/api/student/classes`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (res.status === 401) {
          localStorage.removeItem("token");
          router.push("/login");
          return;
        }

        const contentType = res.headers.get("content-type");
        if (!contentType || !contentType.includes("application/json")) {
          // Use mock data for now
          setClasses([
            { _id: 1, name: "2024 Advanced Level Batch A", current_week: 12 },
            { _id: 2, name: "2025 Revision Class", current_week: 4 }
          ]);
          setRankings([
            { rank: 1, display_class_id: "STU-0012", marks: 98 },
            { rank: 2, display_class_id: "STU-0045", marks: 95 },
            { rank: 3, display_class_id: "STU-0089", marks: 92 },
          ]);
          setLoading(false);
          return;
        }

        if (!res.ok) {
          const errorText = await res.text();
          throw new Error(
            `Failed to load classes (${res.status}) ${errorText || ""}`.trim()
          );
        }

        const data = await res.json();
        setClasses(data.classes || []);
        // Placeholder for rankings if they come from another endpoint
        setRankings(data.rankings || []);
      } catch (err) {
        setError(err.message || "Something went wrong");
      } finally {
        setLoading(false);
      }
    };

    fetchClasses();
  }, [router]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-slate-950 space-y-4">
        <p className="text-red-400 bg-red-500/10 px-6 py-4 rounded-xl border border-red-500/20">{error}</p>
        <button
          onClick={() => router.push("/login")}
          className="px-6 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl transition shadow-lg shadow-indigo-500/20"
        >
          Back to login
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 font-sans selection:bg-indigo-500/30">
      <Navbar />
      <Sidebar />
      <div className="pt-16 pl-0 md:pl-64">
        <main className="p-4 md:p-8 max-w-7xl mx-auto space-y-8 mt-6">
          
          {/* Header */}
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-900/40 p-6 rounded-2xl border border-slate-800/60 backdrop-blur-sm"
          >
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-cyan-500 flex items-center justify-center shadow-lg shadow-indigo-500/20 border border-slate-700">
                <UserCircle2 className="w-8 h-8 text-white" />
              </div>
              <div>
                <h1 className="text-2xl md:text-3xl font-bold text-white tracking-tight">Welcome, {student?.name}</h1>
                <p className="text-slate-400 mt-1 flex items-center gap-2">
                  <span className="bg-cyan-500/20 text-cyan-300 px-2.5 py-0.5 rounded-full text-xs font-medium border border-cyan-500/30 uppercase tracking-wider">
                    {student?.role}
                  </span>
                  <span className="text-slate-300 font-mono text-sm">{student?.display_class_id}</span>
                  <span className="text-slate-600">•</span>
                  <span>{student?.district_name}</span>
                </p>
              </div>
            </div>
            <button className="px-5 py-2.5 bg-indigo-600/10 hover:bg-indigo-600/20 border border-indigo-500/20 text-indigo-300 rounded-xl font-medium transition-all flex items-center gap-2">
              <Star className="w-4 h-4" />
              My Progress
            </button>
          </motion.div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* My Classes */}
            <motion.div 
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
              className="lg:col-span-2 bg-slate-900/40 rounded-2xl border border-slate-800/60 overflow-hidden flex flex-col"
            >
              <div className="p-6 border-b border-slate-800/60">
                <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-indigo-400" /> Enrolled Classes
                </h2>
              </div>
              <div className="p-6 flex-1 bg-slate-950/20">
                {classes.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-slate-500 py-10">
                    <BookOpen className="w-12 h-12 mb-3 opacity-20" />
                    <p>You are not enrolled in any classes</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {classes.map(cls => (
                      <div key={cls._id} className="bg-slate-800/40 border border-slate-700/50 p-5 rounded-xl hover:border-indigo-500/50 transition-all group relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/5 rounded-bl-full pointer-events-none"></div>
                        <div className="flex justify-between items-start mb-5 relative z-10">
                          <h3 className="font-semibold text-white text-lg group-hover:text-indigo-300 transition-colors pr-2">{cls.name}</h3>
                        </div>
                        
                        <div className="flex items-center gap-4 mb-5 relative z-10">
                          {cls.current_week && (
                            <span className="bg-emerald-500/10 text-emerald-400 text-xs px-2 py-1 rounded-lg border border-emerald-500/20">
                              Week {cls.current_week}
                            </span>
                          )}
                        </div>

                        <button
                          onClick={() => router.push(`/student/class?id=${cls._id}`)}
                          className="w-full px-3 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/20 rounded-lg text-sm transition-all flex items-center justify-center gap-2 group-hover:gap-3"
                        >
                          Enter Class <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>

            {/* Right Column: Rankings */}
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 }}
              className="space-y-6"
            >
              <div className="bg-slate-900/40 rounded-2xl border border-slate-800/60 overflow-hidden">
                <div className="p-5 border-b border-slate-800/60 flex justify-between items-center bg-gradient-to-r from-amber-500/10 to-transparent">
                  <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                    <Trophy className="w-5 h-5 text-amber-400" /> Top Performers
                  </h2>
                </div>
                <div className="p-2 bg-slate-950/30">
                  {rankings.length === 0 ? (
                    <p className="text-slate-500 text-center py-6 text-sm">Rankings updating soon</p>
                  ) : (
                    <div className="space-y-1">
                      {rankings.map((r, index) => (
                        <div key={r.rank} className="p-3 flex items-center hover:bg-slate-800/40 rounded-xl transition-colors">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm mr-3
                            ${index === 0 ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' : 
                              index === 1 ? 'bg-slate-300/20 text-slate-300 border border-slate-400/30' : 
                              index === 2 ? 'bg-orange-700/20 text-orange-400 border border-orange-700/30' : 
                              'bg-slate-800 text-slate-400'}`}>
                            {r.rank}
                          </div>
                          <div className="flex-1">
                            <h3 className="font-medium text-slate-200 text-sm font-mono">{r.display_class_id}</h3>
                          </div>
                          <div className="flex items-center gap-1.5 text-indigo-300 bg-indigo-500/10 px-2 py-1 rounded border border-indigo-500/20 text-sm font-medium">
                            {r.marks} <Award className="w-3.5 h-3.5" />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        </main>
      </div>
    </div>
  );
}
