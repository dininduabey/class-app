'use client';
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import Sidebar from "@/components/Sidebar";
import { motion } from "framer-motion";
import { 
  Building2, Users, BookOpen, UserCircle2, 
  MessageCircle, MessagesSquare, ChevronRight,
  UserCheck
} from "lucide-react";

export default function CrewDashboard() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [crew, setCrew] = useState(null);
  const [district, setDistrict] = useState(null);
  const [classes, setClasses] = useState([]);
  const [chatWindows, setChatWindows] = useState([]);
  const [announcements, setAnnouncements] = useState([]);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      router.push("/login");
      return;
    }

    fetch(`${process.env.NEXT_PUBLIC_BACKEND_API_URL || 'http://localhost:5000'}/api/crew/dashboard`, {
      headers: {
        Authorization: `Bearer ${token}`
      }
    })
      .then(async (res) => {
        const contentType = res.headers.get("content-type");
        if (!contentType || !contentType.includes("application/json")) {
          // Use mock data for now
          setCrew({ name: "Nuwan Perera", user_id: "CRW-0042", role: "crew" });
          setDistrict({ name: "Colombo" });
          setClasses([
            { id: 1, name: "2024 Advanced Level Batch A", current_week: 12 },
            { id: 2, name: "2025 Revision Class", current_week: 4 }
          ]);
          setChatWindows([
            { class_id: 1, class_name: "2024 Advanced Level Batch A", isOpen: true },
            { class_id: 2, class_name: "2025 Revision Class", isOpen: false }
          ]);
          setAnnouncements([
            { id: 1, class_name: "All Classes", content: "Platform maintenance scheduled for this weekend.", created_at: "2 hours ago" }
          ]);
          setLoading(false);
          return;
        }

        const data = await res.json();

        if (!res.ok) {
          throw new Error(data.message || "Unauthorized");
        }

        setCrew(data.crew);
        setDistrict(data.district);
        setClasses(data.classes);
        setChatWindows(data.chatWindows);
        setAnnouncements(data.announcements);
        setLoading(false);
      })
      .catch(() => {
        localStorage.removeItem("token");
        router.push("/login");
      });
  }, [router]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin"></div>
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
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-500/20 border border-slate-700">
                <UserCheck className="w-8 h-8 text-white" />
              </div>
              <div>
                <h1 className="text-2xl md:text-3xl font-bold text-white tracking-tight">Welcome, {crew?.name}</h1>
                <p className="text-slate-400 mt-1 flex items-center gap-2">
                  <span className="bg-blue-500/20 text-blue-300 px-2.5 py-0.5 rounded-full text-xs font-medium border border-blue-500/30 uppercase tracking-wider">
                    {crew?.role}
                  </span>
                  <span className="text-slate-300">ID: {crew?.user_id}</span>
                  <span className="text-slate-600">•</span>
                  <span>{district?.name} District</span>
                </p>
              </div>
            </div>
            <button className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-medium transition-all shadow-lg shadow-indigo-500/25 flex items-center gap-2">
              <Users className="w-4 h-4" />
              Manage Students
            </button>
          </motion.div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Managed Classes */}
            <motion.div 
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
              className="lg:col-span-2 bg-slate-900/40 rounded-2xl border border-slate-800/60 overflow-hidden flex flex-col"
            >
              <div className="p-6 border-b border-slate-800/60">
                <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-indigo-400" /> Managed Classes
                </h2>
              </div>
              <div className="p-6 flex-1 bg-slate-950/20">
                {classes.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-slate-500 py-10">
                    <BookOpen className="w-12 h-12 mb-3 opacity-20" />
                    <p>No classes assigned</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {classes.map(cls => (
                      <div key={cls.id} className="bg-slate-800/40 border border-slate-700/50 p-5 rounded-xl hover:border-indigo-500/50 transition-all group">
                        <div className="flex justify-between items-start mb-5">
                          <h3 className="font-semibold text-white text-lg group-hover:text-indigo-300 transition-colors pr-2">{cls.name}</h3>
                          <span className="bg-emerald-500/10 text-emerald-400 text-xs px-2 py-1 rounded-lg border border-emerald-500/20 whitespace-nowrap">
                            Week {cls.current_week}
                          </span>
                        </div>
                        
                        <div className="flex gap-2 mt-auto">
                          <button
                            onClick={() => router.push(`/crew/class/${cls.id}`)}
                            className="flex-1 px-3 py-2 bg-indigo-600/10 hover:bg-indigo-600/20 text-indigo-300 border border-indigo-500/20 rounded-lg text-sm transition-colors text-center"
                          >
                            Open Class
                          </button>
                          <button
                            onClick={() => router.push(`/crew/class/${cls.id}/students`)}
                            className="flex-1 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 rounded-lg text-sm transition-colors text-center flex justify-center items-center gap-1.5"
                          >
                            <Users className="w-4 h-4" /> Students
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>

            {/* Right Column */}
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 }}
              className="space-y-6"
            >
              {/* Chat Windows */}
              <div className="bg-slate-900/40 rounded-2xl border border-slate-800/60 overflow-hidden">
                <div className="p-5 border-b border-slate-800/60">
                  <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                    <MessageCircle className="w-5 h-5 text-blue-400" /> Chat Windows
                  </h2>
                </div>
                <div className="p-2">
                  {chatWindows.length === 0 ? (
                    <p className="text-slate-500 text-center py-6 text-sm">No chat windows configured</p>
                  ) : (
                    <div className="space-y-1">
                      {chatWindows.map(cw => (
                        <div key={cw.class_id} className="p-4 hover:bg-slate-800/50 rounded-xl transition-colors flex justify-between items-center group">
                          <div className="flex-1 pr-3">
                            <h3 className="font-medium text-slate-200 group-hover:text-blue-300 transition-colors text-sm line-clamp-1">{cw.class_name}</h3>
                            <div className="mt-1">
                              {cw.isOpen ? (
                                <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">Open</span>
                              ) : (
                                <span className="text-[10px] uppercase font-bold tracking-wider text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/20">Closed</span>
                              )}
                            </div>
                          </div>
                          <button
                            onClick={() => router.push(`/crew/chat?classId=${cw.class_id}`)}
                            className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center text-slate-300 hover:bg-blue-600 hover:text-white transition-colors"
                          >
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Announcements */}
              <div className="bg-slate-900/40 rounded-2xl border border-slate-800/60 overflow-hidden">
                <div className="p-5 border-b border-slate-800/60">
                  <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                    <MessagesSquare className="w-5 h-5 text-amber-400" /> Recent Wall Activity
                  </h2>
                </div>
                <div className="p-2">
                  {announcements.length === 0 ? (
                    <p className="text-slate-500 text-center py-6 text-sm">No recent activity</p>
                  ) : (
                    <div className="space-y-1">
                      {announcements.map(post => (
                        <div key={post.id} className="p-4 hover:bg-slate-800/50 rounded-xl transition-colors">
                          <div className="flex justify-between items-start mb-2">
                            <span className="text-xs font-medium text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20 line-clamp-1">{post.class_name}</span>
                          </div>
                          <p className="text-sm text-slate-300">{post.content}</p>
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
