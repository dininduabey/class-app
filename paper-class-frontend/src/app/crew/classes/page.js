'use client';
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import Sidebar from "@/components/Sidebar";
import { motion } from "framer-motion";
import { BookOpen, Users, LogIn, Calendar, Library } from "lucide-react";

export default function CrewClassesPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [classes, setClasses] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchClasses = async () => {
      try {
        const token = localStorage.getItem("token");
        if (!token) {
          router.push("/login");
          return;
        }

        const response = await fetch(
          `${process.env.NEXT_PUBLIC_BACKEND_API_URL}/api/crew/classes`,
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.message || "Failed to fetch classes");
        }

        setClasses(data.classes || []);
      } catch (err) {
        setError(err.message || "Something went wrong");
      } finally {
        setLoading(false);
      }
    };

    fetchClasses();
  }, [router]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200">
      <Navbar />
      <Sidebar />
      <main className="pt-20 pl-0 md:pl-64 pr-4 md:pr-8 pb-8">
        <div className="max-w-7xl mx-auto space-y-6 mt-6">
          <div className="flex items-center gap-3 mb-8">
            <div className="p-3 bg-indigo-500/10 rounded-xl border border-indigo-500/20">
              <Library className="w-6 h-6 text-indigo-400" />
            </div>
            <h1 className="text-2xl md:text-3xl font-bold text-white tracking-tight">All Classes</h1>
          </div>

          {loading ? (
            <div className="bg-slate-900/40 p-6 rounded-2xl border border-slate-800/60 flex justify-center">
              <div className="w-8 h-8 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin"></div>
            </div>
          ) : error ? (
            <div className="bg-rose-500/10 border border-rose-500/20 text-rose-400 px-4 py-3 rounded-xl flex items-center gap-3">
              {error}
            </div>
          ) : classes.length === 0 ? (
            <div className="bg-slate-900/40 p-12 rounded-2xl border border-slate-800/60 text-center">
              <BookOpen className="w-12 h-12 text-slate-700 mx-auto mb-4" />
              <p className="text-slate-400">No classes assigned.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {classes.map((cls, idx) => (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  key={cls._id} 
                  className="bg-slate-900/40 border border-slate-800/60 p-6 rounded-2xl hover:border-indigo-500/50 hover:bg-slate-800/40 transition-all group flex flex-col h-full relative overflow-hidden"
                >
                  <div className="mb-4">
                    <h3 className="text-xl font-bold text-white group-hover:text-indigo-300 transition-colors">{cls.name}</h3>
                  </div>
                  
                  <div className="space-y-2 mb-6 flex-1">
                    {cls.current_week && (
                      <p className="text-sm text-slate-400 flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-slate-500" />
                        <span className="text-slate-300">Current Week: {cls.current_week}</span>
                      </p>
                    )}
                  </div>

                  {/* Action Buttons */}
                  <div className="flex gap-2 mt-auto pt-4 border-t border-slate-800/60">
                    <button
                      onClick={() => router.push(`/crew/class/${cls._id}`)}
                      className="flex-1 px-3 py-2.5 bg-indigo-600/10 hover:bg-indigo-600/20 text-indigo-400 rounded-xl text-sm transition-colors border border-indigo-500/20 flex items-center justify-center gap-1.5"
                    >
                      <LogIn className="w-4 h-4" /> Open
                    </button>
                    <button
                      onClick={() => router.push(`/crew/class/${cls._id}/students`)}
                      className="flex-1 px-3 py-2.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 rounded-xl text-sm transition-colors border border-emerald-500/20 flex items-center justify-center gap-1.5"
                    >
                      <Users className="w-4 h-4" /> Students
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
