'use client';
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import Sidebar from "@/components/Sidebar";
import { motion } from "framer-motion";
import { BookOpen, Search, Plus, Archive, Edit, Trash2, Eye, Library } from "lucide-react";

export default function ClassesPage() {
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
          `${process.env.NEXT_PUBLIC_BACKEND_API_URL}/api/tutor/classes`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        // Check if response is JSON
        const contentType = response.headers.get("content-type");
        if (!contentType || !contentType.includes("application/json")) {
          console.warn("API endpoint not returning JSON, using mock data");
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
        console.error("Error fetching classes:", err);
        // Don't show error for API not ready, just use empty state
        setClasses([]);
      } finally {
        setLoading(false);
      }
    };

    fetchClasses();
  }, [router]);

  // Filter classes by type (all, active, archived)
  const filteredByType = classes.filter(cls => {
    if (classType === "active") return !cls.archived;
    if (classType === "archived") return cls.archived;
    return true; // "all" shows everything
  });

  // Group classes by year (or grade)
  const groupedClasses = filteredByType.reduce((acc, cls) => {
    const year = cls.year || cls.grade || "Unassigned";
    if (!acc[year]) {
      acc[year] = [];
    }
    acc[year].push(cls);
    return acc;
  }, {});

  // Sort years
  const sortedYears = Object.keys(groupedClasses).sort((a, b) => {
    if (a === "Unassigned") return 1;
    if (b === "Unassigned") return -1;
    return a.localeCompare(b);
  });

  // Filter classes based on search
  const filteredGroupedClasses = {};
  sortedYears.forEach(year => {
    const filtered = groupedClasses[year].filter(cls =>
      cls.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (cls.subject && cls.subject.toLowerCase().includes(searchTerm.toLowerCase()))
    );
    if (filtered.length > 0) {
      filteredGroupedClasses[year] = filtered;
    }
  });

  const handleDeleteClass = async (classId, className) => {
    if (!confirm(`Are you sure you want to delete "${className}"?`)) {
      return;
    }

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_BACKEND_API_URL}/api/tutor/class/${classId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || "Failed to delete class");
      }

      // Refetch classes after deletion
      const classesResponse = await fetch(
        `${process.env.NEXT_PUBLIC_BACKEND_API_URL}/api/tutor/classes`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (classesResponse.ok) {
        const classesData = await classesResponse.json();
        setClasses(classesData.classes || []);
      }
    } catch (err) {
      alert(err.message);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200">
      <Navbar />
      <Sidebar />
      <main className="pt-20 pl-0 md:pl-64 pr-4 md:pr-8 pb-8">
        <div className="max-w-7xl mx-auto space-y-8 mt-6">
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-slate-900/40 p-6 rounded-2xl border border-slate-800/60 backdrop-blur-sm"
          >
            <div className="flex items-center gap-3">
              <div className="p-3 bg-indigo-500/10 rounded-xl border border-indigo-500/20">
                <Library className="w-6 h-6 text-indigo-400" />
              </div>
              <h1 className="text-2xl md:text-3xl font-bold text-white tracking-tight">All Classes</h1>
            </div>
            <div className="flex flex-col md:flex-row items-center gap-4 w-full md:w-auto">
              <div className="flex items-center gap-2 w-full md:w-auto">
                <label className="text-sm font-medium text-slate-400 hidden md:block">Filter:</label>
                <select
                  value={classType}
                  onChange={(e) => setClassType(e.target.value)}
                  className="w-full md:w-auto border border-slate-700/50 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-800 text-white"
                >
                  <option value="active">Active</option>
                  <option value="archived">Archived</option>
                  <option value="all">All</option>
                </select>
              </div>
              <button
                onClick={() => router.push('/tutor/class/create')}
                className="w-full md:w-auto px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl transition-all shadow-lg shadow-indigo-500/20 font-medium flex items-center justify-center gap-2"
              >
                <Plus className="w-5 h-5" />
                Create New Class
              </button>
            </div>
          </motion.div>

          {/* Search Bar */}
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="relative"
          >
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <Search className="h-5 w-5 text-slate-500" />
            </div>
            <input
              type="text"
              placeholder="Search classes by name or subject..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full border border-slate-700/50 rounded-xl pl-11 pr-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-900/50 text-white placeholder:text-slate-500 transition-all"
            />
          </motion.div>

          {/* Classes grouped by year */}
          {Object.keys(filteredGroupedClasses).length === 0 ? (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="bg-slate-900/40 p-12 rounded-2xl border border-slate-800/60 flex flex-col items-center justify-center text-center"
            >
              <BookOpen className="w-16 h-16 text-slate-700 mb-4" />
              <p className="text-slate-400 text-lg max-w-md">
                {searchTerm ? "No classes found matching your search." : "No classes created yet. Click 'Create New Class' to get started."}
              </p>
            </motion.div>
          ) : (
            <div className="space-y-10">
              {Object.keys(filteredGroupedClasses).map((year, idx) => (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 + idx * 0.1 }}
                  key={year}
                >
                  <div className="flex items-center gap-4 mb-6">
                    <h2 className="text-xl font-bold text-white bg-slate-800/50 px-4 py-1.5 rounded-lg border border-slate-700/50">
                      {year}
                    </h2>
                    <div className="h-px flex-1 bg-slate-800/60"></div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                    {filteredGroupedClasses[year].map(cls => (
                      <div
                        key={cls._id}
                        className="bg-slate-900/40 border border-slate-800/60 p-6 rounded-2xl hover:border-indigo-500/50 hover:bg-slate-800/40 transition-all group cursor-pointer flex flex-col h-full relative overflow-hidden"
                        onClick={() => router.push(`/tutor/class/${cls._id}`)}
                      >
                        {cls.archived && (
                          <div className="absolute top-4 right-4 text-xs font-medium bg-amber-500/10 text-amber-400 px-2 py-1 rounded-md border border-amber-500/20">
                            Archived
                          </div>
                        )}
                        <div className="mb-4 pr-16">
                          <h3 className="text-xl font-bold text-white group-hover:text-indigo-300 transition-colors">{cls.name}</h3>
                        </div>
                        
                        <div className="space-y-2 mb-6 flex-1">
                          {cls.subject && (
                            <p className="text-sm text-slate-400 flex items-center gap-2">
                              <BookOpen className="w-4 h-4 text-slate-500" />
                              <span className="text-slate-300">{cls.subject}</span>
                            </p>
                          )}
                          <p className="text-sm text-slate-400 flex items-center gap-2">
                            <span className="w-4 h-4 rounded-full bg-slate-800 flex items-center justify-center text-[10px] text-slate-500">S</span>
                            <span className="text-slate-300">{cls.student_count || 0} Students</span>
                          </p>
                        </div>

                        {/* Action Buttons */}
                        <div className="flex gap-2 mt-auto pt-4 border-t border-slate-800/60" onClick={(e) => e.stopPropagation()}>
                          <button
                            onClick={() => router.push(`/tutor/class/${cls._id}`)}
                            className="flex-1 px-3 py-2.5 bg-indigo-600/10 hover:bg-indigo-600/20 text-indigo-400 rounded-xl text-sm transition-colors border border-indigo-500/20 flex items-center justify-center gap-1.5"
                          >
                            <Eye className="w-4 h-4" /> View
                          </button>
                          {!cls.archived && (
                            <>
                              <button
                                onClick={() => router.push(`/tutor/class/${cls._id}/edit`)}
                                className="px-3 py-2.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 rounded-xl text-sm transition-colors border border-amber-500/20 flex items-center justify-center"
                                title="Edit"
                              >
                                <Edit className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteClass(cls._id, cls.name)}
                                className="px-3 py-2.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 rounded-xl text-sm transition-colors border border-rose-500/20 flex items-center justify-center"
                                title="Delete"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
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
