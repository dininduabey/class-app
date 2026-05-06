"use client";

import { useEffect, useMemo, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Navbar from "@/components/Navbar";
import Sidebar from "@/components/Sidebar";
import { motion } from "framer-motion";
import { ArrowLeft, BookOpen, FileText, CheckCircle2, AlertCircle, Eye, Calendar, MapPin } from "lucide-react";

function StudentClassContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const id = useMemo(() => searchParams.get("id"), [searchParams]);

  const [loading, setLoading] = useState(true);
  const [classData, setClassData] = useState(null);
  const [papers, setPapers] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) return;

    const fetchClassDetails = async () => {
      try {
        const token = localStorage.getItem("token");
        if (!token) {
          router.push("/login");
          return;
        }

        const response = await fetch(
          `${process.env.NEXT_PUBLIC_BACKEND_API_URL || 'http://localhost:5000'}/api/student/class/${id}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const contentType = response.headers.get("content-type");
        if (!contentType || !contentType.includes("application/json")) {
          // Use mock data for now
          setClassData({
            name: "2024 Advanced Level Batch A",
            year: "2024",
            subject: "Combined Mathematics",
            district: "Colombo",
            archived: false,
            description: "Main theory class for 2024 batch students."
          });
          setPapers([
            { _id: 1, week: 12, title: "Mid Term Mechanics Paper", paper_url: "#", answersheet_url: "#", ranking: { marks: 85, rank: 12, total: 450 } },
            { _id: 2, week: 11, title: "Pure Math Quiz 3", paper_url: "#", answersheet_url: null, ranking: { marks: 92, rank: 3, total: 450 } },
          ]);
          setLoading(false);
          return;
        }

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Failed to load class");
        }

        setClassData(data.class);
        setPapers(data.papers || []);
      } catch (err) {
        setError(err.message || "Failed to load class");
      } finally {
        setLoading(false);
      }
    };

    fetchClassDetails();
  }, [id, router]);

  if (loading) {
    return (
      <div className="pt-20 pl-0 md:pl-64 flex items-center justify-center min-h-[80vh]">
        <div className="w-12 h-12 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (error || !classData) {
    return (
      <div className="pt-20 pl-0 md:pl-64 p-4 md:p-8 max-w-7xl mx-auto">
        <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-6 rounded-2xl flex flex-col items-center justify-center gap-4 py-12">
          <AlertCircle className="w-12 h-12 text-red-400 opacity-80" />
          <p className="text-lg">{error || "Class not found"}</p>
          <button
            onClick={() => router.push("/student/classes")}
            className="mt-4 px-6 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl transition-colors flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" /> Back to My Classes
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="pt-20 pl-0 md:pl-64">
      <main className="p-4 md:p-8 max-w-7xl mx-auto space-y-6 mt-6">
        <button
          onClick={() => router.push("/student/classes")}
          className="flex items-center gap-2 text-slate-400 hover:text-indigo-400 transition-colors text-sm font-medium w-fit mb-2"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Classes
        </button>

        {/* Class Details Header */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-slate-900/40 p-6 md:p-8 rounded-3xl border border-slate-800/60 backdrop-blur-sm relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 pointer-events-none"></div>
          
          <div className="relative z-10">
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
              <div>
                <h1 className="text-3xl font-bold text-white mb-4">{classData.name}</h1>
                <div className="flex flex-wrap items-center gap-4 text-sm">
                  <div className="flex items-center gap-1.5 text-slate-300 bg-slate-800/50 px-3 py-1.5 rounded-lg border border-slate-700/50">
                    <Calendar className="w-4 h-4 text-indigo-400" />
                    <span>Year {classData.year || "N/A"}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-300 bg-slate-800/50 px-3 py-1.5 rounded-lg border border-slate-700/50">
                    <BookOpen className="w-4 h-4 text-emerald-400" />
                    <span>{classData.subject || "N/A"}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-300 bg-slate-800/50 px-3 py-1.5 rounded-lg border border-slate-700/50">
                    <MapPin className="w-4 h-4 text-rose-400" />
                    <span>{classData.district || "N/A"}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className={`px-2.5 py-1 rounded-md text-xs font-bold uppercase tracking-wider ${
                      classData.archived 
                        ? "bg-rose-500/10 text-rose-400 border border-rose-500/20" 
                        : "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                    }`}>
                      {classData.archived ? "Archived" : "Active"}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {classData.description && (
              <div className="mt-6 pt-6 border-t border-slate-800/60">
                <p className="text-slate-400 leading-relaxed text-sm md:text-base max-w-3xl">
                  {classData.description}
                </p>
              </div>
            )}
          </div>
        </motion.div>

        {/* Papers Section */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-slate-900/40 rounded-3xl border border-slate-800/60 overflow-hidden"
        >
          <div className="p-6 border-b border-slate-800/60">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <FileText className="w-6 h-6 text-indigo-400" /> 
              Class Papers & Assignments
            </h2>
          </div>
          
          <div className="p-6">
            {papers.length === 0 ? (
              <div className="text-center py-12 text-slate-500 bg-slate-950/30 rounded-2xl border border-slate-800/50 border-dashed">
                <FileText className="w-12 h-12 mx-auto mb-3 opacity-20" />
                <p>No papers have been added to this class yet.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {papers.map((paper, index) => (
                  <motion.div 
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.1 + index * 0.05 }}
                    key={paper._id} 
                    className="bg-slate-800/40 border border-slate-700/50 rounded-2xl p-5 hover:border-indigo-500/40 transition-colors group relative overflow-hidden"
                  >
                    <div className="absolute left-0 top-0 bottom-0 w-1 bg-indigo-500/50 rounded-l-2xl opacity-0 group-hover:opacity-100 transition-opacity"></div>
                    
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                      <div className="flex-1">
                        <div className="flex flex-wrap items-center gap-3 mb-2">
                          <span className="bg-indigo-500/10 text-indigo-400 text-xs font-bold px-2 py-1 rounded border border-indigo-500/20">
                            {paper.week ? `WEEK ${paper.week}` : "NO WEEK"}
                          </span>
                          <h3 className="text-lg font-bold text-white group-hover:text-indigo-300 transition-colors">
                            {paper.title}
                          </h3>
                        </div>
                        
                        <div className="flex flex-wrap gap-3 mt-4">
                          <a
                            href={`${process.env.NEXT_PUBLIC_BACKEND_API_URL || 'http://localhost:5000'}${paper.paper_url}`}
                            target="_blank"
                            rel="noreferrer"
                            className="flex items-center gap-1.5 text-sm bg-slate-800 hover:bg-indigo-600 text-slate-300 hover:text-white px-4 py-2 rounded-lg transition-colors border border-slate-700"
                          >
                            <Eye className="w-4 h-4" /> View Paper
                          </a>
                          
                          {paper.answersheet_url ? (
                            <a
                              href={`${process.env.NEXT_PUBLIC_BACKEND_API_URL || 'http://localhost:5000'}${paper.answersheet_url}`}
                              target="_blank"
                              rel="noreferrer"
                              className="flex items-center gap-1.5 text-sm bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 px-4 py-2 rounded-lg transition-colors border border-emerald-500/20"
                            >
                              <CheckCircle2 className="w-4 h-4" /> Answer Sheet
                            </a>
                          ) : (
                            <div className="flex items-center gap-1.5 text-sm bg-slate-900/50 text-slate-500 px-4 py-2 rounded-lg border border-slate-800/50 cursor-not-allowed">
                              <AlertCircle className="w-4 h-4" /> No Answer Sheet
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 w-full lg:w-auto">
                        <div className="bg-slate-900/50 border border-slate-700/50 rounded-xl px-4 py-3 flex flex-col justify-center items-center text-center">
                          <p className="text-slate-500 text-xs uppercase font-semibold mb-1 tracking-wider">Status</p>
                          <p className={`font-bold text-sm ${paper.ranking?.marks != null ? "text-emerald-400" : "text-amber-400"}`}>
                            {paper.ranking?.marks != null ? "Graded" : "Pending"}
                          </p>
                        </div>
                        <div className="bg-slate-900/50 border border-slate-700/50 rounded-xl px-4 py-3 flex flex-col justify-center items-center text-center">
                          <p className="text-slate-500 text-xs uppercase font-semibold mb-1 tracking-wider">Marks</p>
                          <p className="font-bold text-white text-lg">
                            {paper.ranking?.marks ?? "—"}
                          </p>
                        </div>
                        <div className="bg-slate-900/50 border border-slate-700/50 rounded-xl px-4 py-3 flex flex-col justify-center items-center text-center col-span-2 sm:col-span-1">
                          <p className="text-slate-500 text-xs uppercase font-semibold mb-1 tracking-wider">Rank</p>
                          <p className="font-bold text-indigo-400 text-lg">
                            {paper.ranking?.rank ? `${paper.ranking.rank}` : "—"}
                            {paper.ranking?.total && <span className="text-slate-500 text-sm font-normal">/{paper.ranking.total}</span>}
                          </p>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </motion.div>
      </main>
    </div>
  );
}

export default function StudentClassPage() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 font-sans selection:bg-indigo-500/30">
      <Navbar />
      <Sidebar />
      <Suspense fallback={
        <div className="pt-20 pl-0 md:pl-64 flex items-center justify-center min-h-[80vh]">
          <div className="w-12 h-12 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin"></div>
        </div>
      }>
        <StudentClassContent />
      </Suspense>
    </div>
  );
}
