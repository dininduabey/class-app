'use client';
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import Sidebar from "@/components/Sidebar";
import { motion } from "framer-motion";
import { 
  Building2, Users, BookOpen, CheckCircle2, 
  Archive, UserCircle2, ChevronRight, GraduationCap, 
  BookMarked, BellRing, Library
} from "lucide-react";

export default function TutorDashboard() {
  const router = useRouter();

  const [tutor, setTutor] = useState(null);
  const [stats, setStats] = useState({
    totalDistricts: 0,
    totalCrews: 0,
    totalClasses: 0,
    activeClasses: 0,
    archivedClasses: 0,
    totalStudents: 0
  });
  const [classes, setClasses] = useState([]);
  const [recentAssignments, setRecentAssignments] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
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
      setTutor({
        name: payload.name,
        email: payload.email,
        role: payload.role,
        subject: payload.subject || "Not specified",
        district_name: payload.district || "Platform Wide"
      });
    } catch (err) {
      localStorage.removeItem("token");
      router.push("/login");
      return;
    }

    const fetchDashboard = async () => {
      try {
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_BACKEND_API_URL || 'http://localhost:5000'}/api/tutor/dashboard`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );

        const contentType = response.headers.get("content-type");
        if (!contentType || !contentType.includes("application/json")) {
          // Use mock data for now
          setStats({
            totalDistricts: 4,
            totalCrews: 12,
            totalClasses: 8,
            activeClasses: 6,
            archivedClasses: 2,
            totalStudents: 1450
          });
          setClasses([
            { id: 1, name: "2024 Advanced Level Batch A", grade: "13", student_count: 450, current_week: 12 },
            { id: 2, name: "2025 Revision Class", grade: "12", student_count: 850, current_week: 4 }
          ]);
          setRecentAssignments([
            { id: 1, title: "Mid Term Mechanics Paper", class_name: "2024 Advanced Level Batch A", due_date: "2024-05-15", submissions: 412, total_students: 450 }
          ]);
          setAnnouncements([
            { id: 1, class_name: "All Classes", content: "Platform maintenance scheduled for this weekend.", created_at: "2 hours ago" }
          ]);
          setLoading(false);
          return;
        }

        const data = await response.json();
        
        if (response.ok) {
          setStats({
            totalDistricts: data.totalDistricts || 0,
            totalCrews: data.totalCrews || 0,
            totalClasses: data.totalClasses || 0,
            activeClasses: data.activeClasses || 0,
            archivedClasses: data.archivedClasses || 0,
            totalStudents: data.totalStudents || 0
          });
          setClasses(data.classes || []);
          setRecentAssignments(data.recentAssignments || []);
          setAnnouncements(data.announcements || []);
        }
      } catch (err) {
        console.error("Error fetching dashboard:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboard();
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

  const statCards = [
    { title: "Total Districts", value: stats.totalDistricts, icon: Building2, color: "text-blue-400", bg: "bg-blue-500/10", border: "border-blue-500/20" },
    { title: "Total Classes", value: stats.totalClasses, icon: BookOpen, color: "text-indigo-400", bg: "bg-indigo-500/10", border: "border-indigo-500/20" },
    { title: "Total Students", value: stats.totalStudents, icon: GraduationCap, color: "text-purple-400", bg: "bg-purple-500/10", border: "border-purple-500/20" },
    { title: "Active Classes", value: stats.activeClasses, icon: CheckCircle2, color: "text-emerald-400", bg: "bg-emerald-500/10", border: "border-emerald-500/20" },
    { title: "Archived Classes", value: stats.archivedClasses, icon: Archive, color: "text-slate-400", bg: "bg-slate-500/10", border: "border-slate-500/20" },
    { title: "Total Crews", value: stats.totalCrews, icon: Users, color: "text-amber-400", bg: "bg-amber-500/10", border: "border-amber-500/20" },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 font-sans selection:bg-indigo-500/30">
      <Navbar />
      <Sidebar />
      <div className="pt-20 pl-0 md:pl-64">
        <main className="p-4 md:p-8 max-w-7xl mx-auto space-y-8 mt-6">
          
          {/* Header */}
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-900/40 p-6 rounded-2xl border border-slate-800/60 backdrop-blur-sm"
          >
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/20 border border-slate-700">
                <UserCircle2 className="w-8 h-8 text-white" />
              </div>
              <div>
                <h1 className="text-2xl md:text-3xl font-bold text-white tracking-tight">Welcome, {tutor?.name}</h1>
                <p className="text-slate-400 mt-1 flex items-center gap-2">
                  <span className="bg-indigo-500/20 text-indigo-300 px-2.5 py-0.5 rounded-full text-xs font-medium border border-indigo-500/30 uppercase tracking-wider">
                    {tutor?.role}
                  </span>
                  <span>{tutor?.subject}</span>
                  <span className="text-slate-600">•</span>
                  <span>{tutor?.district_name}</span>
                </p>
              </div>
            </div>
            <button className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-medium transition-all shadow-lg shadow-indigo-500/25 flex items-center gap-2">
              <BookOpen className="w-4 h-4" />
              Create Class
            </button>
          </motion.div>

          {/* Stats Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
            {statCards.map((stat, index) => {
              const Icon = stat.icon;
              return (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  key={index}
                  className={`bg-slate-900/50 p-6 rounded-2xl border ${stat.border} hover:bg-slate-800/50 transition-colors group relative overflow-hidden`}
                >
                  <div className={`absolute -right-6 -top-6 w-24 h-24 rounded-full ${stat.bg} blur-2xl group-hover:bg-opacity-70 transition-all`}></div>
                  <div className="flex justify-between items-start relative z-10">
                    <div>
                      <p className="text-slate-400 text-sm font-medium mb-1">{stat.title}</p>
                      <h3 className="text-3xl font-bold text-white">{stat.value}</h3>
                    </div>
                    <div className={`p-3 rounded-xl ${stat.bg} ${stat.color}`}>
                      <Icon className="w-6 h-6" />
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Classes List */}
            <motion.div 
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 }}
              className="lg:col-span-2 bg-slate-900/40 rounded-2xl border border-slate-800/60 overflow-hidden flex flex-col"
            >
              <div className="p-6 border-b border-slate-800/60 flex justify-between items-center">
                <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                  <Library className="w-5 h-5 text-indigo-400" /> My Active Classes
                </h2>
                <button className="text-sm text-indigo-400 hover:text-indigo-300 transition-colors">View All</button>
              </div>
              <div className="p-6 flex-1 bg-slate-950/20">
                {classes.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-slate-500 py-10">
                    <BookOpen className="w-12 h-12 mb-3 opacity-20" />
                    <p>No classes assigned yet</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {classes.map((cls, idx) => (
                      <div key={cls._id || cls.id || idx} className="bg-slate-800/40 border border-slate-700/50 p-5 rounded-xl hover:border-indigo-500/50 transition-all group">
                        <div className="flex justify-between items-start mb-4">
                          <div>
                            <h3 className="font-semibold text-white text-lg group-hover:text-indigo-300 transition-colors">{cls.name}</h3>
                            <p className="text-sm text-slate-400 mt-1">Grade {cls.grade || "N/A"}</p>
                          </div>
                          <span className="bg-emerald-500/10 text-emerald-400 text-xs px-2 py-1 rounded-lg border border-emerald-500/20">
                            Week {cls.current_week}
                          </span>
                        </div>
                        
                        <div className="flex items-center gap-4 mb-5">
                          <div className="flex items-center gap-1.5 text-sm text-slate-300">
                            <Users className="w-4 h-4 text-slate-500" />
                            <span>{cls.student_count || 0} Students</span>
                          </div>
                        </div>

                        <div className="flex gap-2">
                          <button
                            onClick={() => router.push(`/tutor/class/${cls._id || cls.id}`)}
                            className="flex-1 px-3 py-2 bg-indigo-600/10 hover:bg-indigo-600/20 text-indigo-300 border border-indigo-500/20 rounded-lg text-sm transition-colors text-center"
                          >
                            Manage
                          </button>
                          <button
                            onClick={() => router.push(`/tutor/class/${cls._id || cls.id}/assignments`)}
                            className="flex-1 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 rounded-lg text-sm transition-colors text-center"
                          >
                            Tasks
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>

            {/* Right Column: Assignments & Announcements */}
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4 }}
              className="space-y-6"
            >
              {/* Recent Assignments */}
              <div className="bg-slate-900/40 rounded-2xl border border-slate-800/60 overflow-hidden">
                <div className="p-5 border-b border-slate-800/60">
                  <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                    <BookMarked className="w-5 h-5 text-amber-400" /> Recent Assignments
                  </h2>
                </div>
                <div className="p-2">
                  {recentAssignments.length === 0 ? (
                    <p className="text-slate-500 text-center py-6 text-sm">No recent assignments</p>
                  ) : (
                    <div className="space-y-1">
                      {recentAssignments.map((assignment, idx) => (
                        <div key={assignment._id || assignment.id || idx} className="p-4 hover:bg-slate-800/50 rounded-xl transition-colors cursor-pointer group">
                          <h3 className="font-medium text-slate-200 group-hover:text-indigo-300 transition-colors">{assignment.title}</h3>
                          <p className="text-xs text-slate-400 mt-1">{assignment.class_name}</p>
                          
                          <div className="mt-3 flex justify-between items-center text-xs">
                            <span className="text-slate-500 bg-slate-800 px-2 py-1 rounded-md">Due: {assignment.due_date || "N/A"}</span>
                            <div className="flex items-center gap-1.5 text-emerald-400">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>{assignment.submissions || 0}/{assignment.total_students || 0}</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Announcements */}
              <div className="bg-slate-900/40 rounded-2xl border border-slate-800/60 overflow-hidden">
                <div className="p-5 border-b border-slate-800/60 flex justify-between items-center">
                  <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                    <BellRing className="w-5 h-5 text-rose-400" /> Announcements
                  </h2>
                  <button className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-2 py-1 rounded-md transition-colors">New</button>
                </div>
                <div className="p-2">
                  {announcements.length === 0 ? (
                    <p className="text-slate-500 text-center py-6 text-sm">No announcements</p>
                  ) : (
                    <div className="space-y-1">
                      {announcements.map((post, idx) => (
                        <div key={post._id || post.id || idx} className="p-4 hover:bg-slate-800/50 rounded-xl transition-colors">
                          <div className="flex justify-between items-start mb-2">
                            <span className="text-xs font-medium text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">{post.class_name}</span>
                            <span className="text-xs text-slate-500">{post.created_at}</span>
                          </div>
                          <p className="text-sm text-slate-300 line-clamp-2">{post.content}</p>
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
