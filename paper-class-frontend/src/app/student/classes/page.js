'use client';
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import Sidebar from "@/components/Sidebar";
import { motion } from "framer-motion";
import { BookOpen, Search, LogIn, Calendar, Filter, Library } from "lucide-react";

export default function StudentClassesPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [classes, setClasses] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [classType, setClassType] = useState("active");

  useEffect(() => {
    const fetchClasses = async () => {
      try {
        const token = localStorage.getItem("token");
        if (!token) {
          router.push("/login");
          return;
        }

        const response = await fetch(
          `${process.env.NEXT_PUBLIC_BACKEND_API_URL}/api/student/classes`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const contentType = response.headers.get("content-type");
        if (!contentType || !contentType.includes("application/json")) {
          setClasses([]);
          setLoading(false);
          return;
        }

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Failed to fetch classes");
        }

        setClasses(data.classes || []);
      } catch (err) {
        setClasses([]);
      } finally {
        setLoading(false);
      }
    };

    fetchClasses();
  }, [router]);

  const filteredByType = classes.filter((cls) => {
    if (classType === "active") return !cls.archived;
    if (classType === "archived") return cls.archived;
    return true;
  });

  const groupedClasses = filteredByType.reduce((acc, cls) => {
    const year = cls.year || cls.grade || "Unassigned";
    if (!acc[year]) {
      acc[year] = [];
    }
    acc[year].push(cls);
    return acc;
  }, {});

  const sortedYears = Object.keys(groupedClasses).sort((a, b) => {
    if (a === "Unassigned") return 1;
    if (b === "Unassigned") return -1;
    return a.localeCompare(b);
  });

  const filteredGroupedClasses = {};
  sortedYears.forEach((year) => {
    const filtered = groupedClasses[year].filter((cls) =>
      cls.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (cls.subject && cls.subject.toLowerCase().includes(searchTerm.toLowerCase()))
    );
    if (filtered.length > 0) {
      filteredGroupedClasses[year] = filtered;
    }
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950">
        <Navbar />
        <Sidebar />
        <div className="pt-20 pl-0 md:pl-64 flex items-center justify-center h-screen">
          <div className="w-8 h-8 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200">
      <Navbar />
      <Sidebar />
      <main className="pt-20 pl-0 md:pl-64 pr-4 md:pr-8 pb-8">
        <div className="max-w-7xl mx-auto space-y-6 mt-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-indigo-500/10 rounded-xl border border-indigo-500/20">
                <Library className="w-6 h-6 text-indigo-400" />
              </div>
              <h1 className="text-2xl md:text-3xl font-bold text-white tracking-tight">My Classes</h1>
            </div>

            <div className="flex items-center gap-3 bg-slate-900/40 border border-slate-800/60 p-2 rounded-xl backdrop-blur-sm">
              <Filter className="w-4 h-4 text-slate-400 ml-2" />
              <label className="text-sm font-medium text-slate-300">Status:</label>
              <select
                value={classType}
                onChange={(e) => setClassType(e.target.value)}
                className="bg-slate-800 border-none rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all cursor-pointer"
              >
                <option value="active">Active</option>
                <option value="archived">Archived</option>
                <option value="all">All</option>
              </select>
            </div>
          </div>

          <div className="relative mb-8 max-w-md">
            <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              placeholder="Search classes by name or subject..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-900/40 border border-slate-800/60 rounded-xl pl-10 pr-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 placeholder:text-slate-600 transition-all backdrop-blur-sm shadow-sm"
            />
          </div>

          {Object.keys(filteredGroupedClasses).length === 0 ? (
            <div className="bg-slate-900/40 p-12 rounded-2xl border border-slate-800/60 text-center">
              <BookOpen className="w-12 h-12 text-slate-700 mx-auto mb-4" />
              <p className="text-slate-400 text-lg">
                {searchTerm ? "No classes found matching your search" : "No classes assigned yet."}
              </p>
            </div>
          ) : (
            <div className="space-y-10">
              {Object.keys(filteredGroupedClasses).map((year) => (
                <div key={year}>
                  <h2 className="text-xl font-bold mb-6 text-white border-b border-slate-800/60 pb-3 flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-indigo-400" />
                    {year}
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                    {filteredGroupedClasses[year].map((cls, idx) => (
                      <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.05 }}
                        key={cls._id}
                        className="bg-slate-900/40 border border-slate-800/60 p-6 rounded-2xl hover:border-indigo-500/50 hover:bg-slate-800/40 transition-all group flex flex-col h-full relative overflow-hidden cursor-pointer"
                        onClick={() => router.push(`/student/class?id=${cls._id}`)}
                      >
                        <div className="mb-4 flex items-start justify-between gap-2">
                          <h3 className="text-xl font-bold text-white group-hover:text-indigo-300 transition-colors line-clamp-2">{cls.name}</h3>
                          {cls.archived && (
                            <span className="shrink-0 px-2 py-1 text-[10px] uppercase tracking-wider font-semibold rounded-full bg-rose-500/10 text-rose-400 border border-rose-500/20">
                              Archived
                            </span>
                          )}
                        </div>

                        <div className="space-y-2 mb-6 flex-1">
                          {cls.subject && (
                            <p className="text-sm text-slate-400 flex items-center gap-2">
                              <BookOpen className="w-4 h-4 text-slate-500" />
                              <span className="text-slate-300">{cls.subject}</span>
                            </p>
                          )}
                        </div>

                        {cls.description && (
                          <p className="text-sm text-slate-500 mb-6 line-clamp-2">
                            {cls.description}
                          </p>
                        )}

                        <div className="mt-auto pt-4 border-t border-slate-800/60" onClick={(e) => e.stopPropagation()}>
                          <button
                            onClick={() => router.push(`/student/class?id=${cls._id}`)}
                            className="w-full px-3 py-2.5 bg-indigo-600/10 hover:bg-indigo-600/20 text-indigo-400 rounded-xl text-sm transition-colors border border-indigo-500/20 flex items-center justify-center gap-1.5"
                          >
                            <LogIn className="w-4 h-4" /> View Class
                          </button>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
