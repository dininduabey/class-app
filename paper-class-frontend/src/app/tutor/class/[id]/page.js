'use client';
import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import Navbar from "@/components/Navbar";
import Sidebar from "@/components/Sidebar";
import { motion, AnimatePresence } from "framer-motion";
import { BookOpen, Users, Shield, Calendar, FileText, CheckCircle, AlertCircle, Search, Plus, Settings } from "lucide-react";

export default function ClassDetailsPage() {
  const router = useRouter();
  const params = useParams();
  const classId = params.id;
  
  const [loading, setLoading] = useState(true);
  const [classData, setClassData] = useState(null);
  const [students, setStudents] = useState([]);
  const [crew, setCrew] = useState([]);
  const [papers, setPapers] = useState([]);
  const [newPaper, setNewPaper] = useState({ title: "", week: "", file: null, answerFile: null });
  const [answerSheetInputs, setAnswerSheetInputs] = useState({});
  const [error, setError] = useState("");
  const [archiving, setArchiving] = useState(false);
  const [showAddPaper, setShowAddPaper] = useState(false);
  const [showAddStudent, setShowAddStudent] = useState(false);
  const [studentSearchId, setStudentSearchId] = useState("");
  const [studentSearchResult, setStudentSearchResult] = useState(null);
  const [studentSearchError, setStudentSearchError] = useState("");
  const [searchingStudent, setSearchingStudent] = useState(false);
  const [assigningStudent, setAssigningStudent] = useState(false);
  const [showAddCrew, setShowAddCrew] = useState(false);
  const [crewSearchId, setCrewSearchId] = useState("");
  const [crewSearchResult, setCrewSearchResult] = useState(null);
  const [crewSearchError, setCrewSearchError] = useState("");
  const [searchingCrew, setSearchingCrew] = useState(false);
  const [assigningCrew, setAssigningCrew] = useState(false);
  const [toggleLoadingId, setToggleLoadingId] = useState(null);
  const [editingPaperId, setEditingPaperId] = useState(null);
  const [editPaper, setEditPaper] = useState({ title: "", week: "", file: null, answerFile: null });
  const [forumUpdating, setForumUpdating] = useState(false);

  const handleArchiveClass = async () => {
    if (!confirm(`Are you sure you want to archive "${classData.name}"? This will prevent any further edits, and no crew or students can be added.`)) {
      return;
    }

    setArchiving(true);
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_BACKEND_API_URL}/api/tutor/class/${classId}/archive`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || "Failed to archive class");
      }

      alert("Class archived successfully!");
      router.push("/tutor/classes");
    } catch (err) {
      alert(err.message);
    } finally {
      setArchiving(false);
    }
  };

  const fetchPapers = async () => {
    const token = localStorage.getItem("token");
    const response = await fetch(
      `${process.env.NEXT_PUBLIC_BACKEND_API_URL}/api/tutor/class/${classId}/papers`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (!response.ok) {
      throw new Error("Failed to fetch papers");
    }

    const data = await response.json();
    setPapers(data.papers || []);
  };

  const handleCreatePaper = async (e) => {
    e.preventDefault();

    try {
      const token = localStorage.getItem("token");
      if (!newPaper.file) {
        alert("Please select a paper file to upload");
        return;
      }

      if (!newPaper.week) {
        alert("Please enter a week");
        return;
      }

      // Check for duplicate name
      const existingPaper = papers.find(p => p.title.toLowerCase() === newPaper.title.toLowerCase());
      if (existingPaper) {
        alert("A paper with this name already exists in this class");
        return;
      }

      const formData = new FormData();
      formData.append("title", newPaper.title);
      formData.append("week", newPaper.week);
      formData.append("paper", newPaper.file);
      if (newPaper.answerFile) {
        formData.append("answersheet", newPaper.answerFile);
      }

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_BACKEND_API_URL}/api/tutor/class/${classId}/papers`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        }
      );

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || "Failed to create paper");
      }

      setNewPaper({ title: "", week: "", file: null, answerFile: null });
      setShowAddPaper(false);
      await fetchPapers();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleAnswerSheetSave = async (paperId) => {
    try {
      const token = localStorage.getItem("token");
      const file = answerSheetInputs[paperId];
      if (!file) {
        alert("Please select an answer sheet file to upload");
        return;
      }

      const formData = new FormData();
      formData.append("answersheet", file);

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_BACKEND_API_URL}/api/tutor/papers/${paperId}/answersheet`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        }
      );

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || "Failed to update answer sheet");
      }

      await fetchPapers();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleToggleAnswerSheetVisibility = async (paperId) => {
    try {
      const currentPaper = papers.find(p => p._id === paperId);
      const newVisibility = !currentPaper.show_answersheet;
      
      setToggleLoadingId(paperId);
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_BACKEND_API_URL}/api/tutor/papers/${paperId}/answersheet/visibility`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ show_answersheet: newVisibility }),
        }
      );

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || "Failed to update visibility");
      }

      await fetchPapers();
    } catch (err) {
      alert(err.message);
    } finally {
      setToggleLoadingId(null);
    }
  };

  const handleToggleForum = async () => {
    try {
      const token = localStorage.getItem("token");
      const currentEnabled = classData?.forum_enabled !== false;
      const newValue = !currentEnabled;
      setForumUpdating(true);

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_BACKEND_API_URL}/api/tutor/class/${classId}/forum`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ enabled: newValue })
        }
      );

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Failed to update forum settings");
      }

      setClassData(data.class);
    } catch (err) {
      alert(err.message);
    } finally {
      setForumUpdating(false);
    }
  };

  const handleDeletePaper = async (paperId) => {
    if (!confirm("Are you sure you want to delete this paper?")) {
      return;
    }

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_BACKEND_API_URL}/api/tutor/papers/${paperId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || "Failed to delete paper");
      }

      await fetchPapers();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleEditPaper = async (paperId) => {
    const paper = papers.find(p => p._id === paperId);
    if (!paper) return;
    setEditingPaperId(paperId);
    setEditPaper({
      title: paper.title || "",
      week: paper.week ? paper.week.toString() : "",
      file: null,
      answerFile: null
    });
  };

  const handleSaveEditPaper = async (e) => {
    e.preventDefault();

    try {
      const token = localStorage.getItem("token");

      if (!editPaper.title || !editPaper.week) {
        alert("Title and week are required");
        return;
      }

      // Check for duplicate name (excluding current paper)
      const existingPaper = papers.find(p => 
        p._id !== editingPaperId && 
        p.title.toLowerCase() === editPaper.title.toLowerCase()
      );
      if (existingPaper) {
        alert("A paper with this name already exists in this class");
        return;
      }

      const formData = new FormData();
      formData.append("title", editPaper.title);
      formData.append("week", editPaper.week);
      if (editPaper.file) {
        formData.append("paper", editPaper.file);
      }
      if (editPaper.answerFile) {
        formData.append("answersheet", editPaper.answerFile);
      }

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_BACKEND_API_URL}/api/tutor/papers/${editingPaperId}`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        }
      );

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || "Failed to update paper");
      }

      setEditingPaperId(null);
      setEditPaper({ title: "", week: "", file: null, answerFile: null });
      await fetchPapers();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleStudentSearch = async (e) => {
    e.preventDefault();
    const trimmedId = studentSearchId.trim();

    if (!trimmedId) {
      setStudentSearchError("Please enter a student ID");
      setStudentSearchResult(null);
      return;
    }

    setSearchingStudent(true);
    setStudentSearchError("");
    setStudentSearchResult(null);

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_BACKEND_API_URL}/api/tutor/class/${classId}/students/search?studentId=${encodeURIComponent(trimmedId)}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Student not found");
      }

      setStudentSearchResult(data);
    } catch (err) {
      setStudentSearchError(err.message);
    } finally {
      setSearchingStudent(false);
    }
  };

  const handleAssignStudent = async () => {
    if (!studentSearchResult?.student?.user_id) {
      return;
    }

    setAssigningStudent(true);
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_BACKEND_API_URL}/api/tutor/class/${classId}/students/assign`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ studentId: studentSearchResult.student.user_id }),
        }
      );

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Failed to assign student");
      }

      setStudents((prev) => {
        const exists = prev.some((student) => student.user_id === data.student.user_id);
        if (exists) return prev;
        return [...prev, data.student];
      });
      setStudentSearchResult({ student: data.student, assigned: true });
    } catch (err) {
      setStudentSearchError(err.message);
    } finally {
      setAssigningStudent(false);
    }
  };

  const handleCrewSearch = async (e) => {
    e.preventDefault();
    const trimmedId = crewSearchId.trim();

    if (!trimmedId) {
      setCrewSearchError("Please enter a crew ID");
      setCrewSearchResult(null);
      return;
    }

    setSearchingCrew(true);
    setCrewSearchError("");
    setCrewSearchResult(null);

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_BACKEND_API_URL}/api/tutor/class/${classId}/crew/search?crewId=${encodeURIComponent(trimmedId)}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Crew not found");
      }

      setCrewSearchResult(data);
    } catch (err) {
      setCrewSearchError(err.message);
    } finally {
      setSearchingCrew(false);
    }
  };

  const handleAssignCrew = async () => {
    if (!crewSearchResult?.crew?.user_id) {
      return;
    }

    setAssigningCrew(true);
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_BACKEND_API_URL}/api/tutor/class/${classId}/crew/assign`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ crewId: crewSearchResult.crew.user_id }),
        }
      );

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Failed to assign crew");
      }

      setCrew((prev) => {
        const exists = prev.some((member) => member.user_id === data.crew.user_id);
        if (exists) return prev;
        return [...prev, data.crew];
      });
      setCrewSearchResult({ crew: data.crew, assigned: true });
    } catch (err) {
      setCrewSearchError(err.message);
    } finally {
      setAssigningCrew(false);
    }
  };

  useEffect(() => {
    const fetchClassDetails = async () => {
      try {
        const token = localStorage.getItem("token");
        if (!token) {
          router.push("/login");
          return;
        }

        const response = await fetch(
          `${process.env.NEXT_PUBLIC_BACKEND_API_URL}/api/tutor/class/${classId}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!response.ok) {
          throw new Error("Failed to fetch class details");
        }

        const data = await response.json();
        
        setClassData(data.class);
        setStudents(data.students || []);
        setCrew(data.crew || []);
        await fetchPapers();
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    if (classId) {
      fetchClassDetails();
    }
  }, [classId, router]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col">
        <Navbar />
        <div className="flex flex-1 pt-20">
          <Sidebar />
          <main className="flex-1 md:pl-64 flex items-center justify-center">
            <div className="w-12 h-12 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin"></div>
          </main>
        </div>
      </div>
    );
  }

  if (error || !classData) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-200 flex flex-col">
        <Navbar />
        <div className="flex flex-1 pt-20">
          <Sidebar />
          <main className="flex-1 md:pl-64 pr-4 md:pr-8 pb-8 flex items-center justify-center min-h-[calc(100vh-80px)]">
            <div className="bg-slate-900/40 p-12 rounded-2xl border border-slate-800/60 text-center max-w-md w-full backdrop-blur-sm shadow-xl">
              <AlertCircle className="w-16 h-16 text-rose-500 mx-auto mb-4 opacity-80" />
              <h2 className="text-xl font-bold text-white mb-2">Class Not Found</h2>
              <p className="text-slate-400 mb-6">{error || "The class you are looking for does not exist or you don't have access."}</p>
              <button
                onClick={() => router.push("/tutor/classes")}
                className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl transition-all shadow-lg shadow-indigo-500/20 font-medium"
              >
                Back to Classes
              </button>
            </div>
          </main>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200">
      <Navbar />
      <Sidebar />
      <main className="pt-20 pl-0 md:pl-64 pr-4 md:pr-8 pb-8">
        <div className="max-w-6xl mx-auto space-y-6 mt-6">
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
            <div className="flex items-center gap-4">
              <div className="p-3.5 bg-indigo-500/10 rounded-2xl border border-indigo-500/20">
                <BookOpen className="w-8 h-8 text-indigo-400" />
              </div>
              <div>
                <div className="flex items-center gap-3">
                  <h1 className="text-2xl md:text-4xl font-bold text-white tracking-tight">{classData.name}</h1>
                  {classData.archived && (
                    <span className="px-2.5 py-1 text-xs uppercase tracking-wider font-semibold rounded-full bg-rose-500/10 text-rose-400 border border-rose-500/20">
                      Archived
                    </span>
                  )}
                </div>
                {classData.subject && (
                  <p className="text-slate-400 mt-1 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-indigo-500"></span>
                    {classData.subject}
                  </p>
                )}
              </div>
            </div>
            
            <div className="flex flex-wrap gap-3">
              {!classData.archived && (
                <>
                  <button
                    onClick={() => router.push(`/tutor/class/${classId}/edit`)}
                    className="px-5 py-2.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 rounded-xl transition-all border border-amber-500/20 font-medium"
                  >
                    Edit Class
                  </button>
                  <button
                    onClick={handleArchiveClass}
                    disabled={archiving}
                    className="px-5 py-2.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 rounded-xl transition-all border border-rose-500/20 font-medium disabled:opacity-50"
                  >
                    {archiving ? "Archiving..." : "Archive Class"}
                  </button>
                </>
              )}
              <button
                onClick={() => router.push("/tutor/classes")}
                className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl transition-all border border-slate-700 font-medium"
              >
                Back to Classes
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
            {/* Class Details Card */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="lg:col-span-2 bg-slate-900/40 rounded-2xl border border-slate-800/60 p-6 backdrop-blur-sm shadow-xl"
            >
              <h2 className="text-lg font-semibold text-white mb-6 flex items-center gap-2">
                <Settings className="w-5 h-5 text-indigo-400" /> Class Information
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
                <div className="space-y-4">
                  <div>
                    <p className="text-sm font-medium text-slate-500 mb-1">Class Name</p>
                    <p className="text-white font-medium">{classData.name}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-500 mb-1">Year / Grade</p>
                    <p className="text-white">{classData.year || "Not specified"}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-500 mb-1">Subject</p>
                    <p className="text-white">{classData.subject || "Not specified"}</p>
                  </div>
                </div>
                <div className="space-y-4">
                  <div>
                    <p className="text-sm font-medium text-slate-500 mb-1">District</p>
                    <p className="text-white">{classData.district || "Not specified"}</p>
                  </div>
                  <div className="flex items-center gap-8">
                    <div>
                      <p className="text-sm font-medium text-slate-500 mb-1">Students</p>
                      <p className="text-xl font-bold text-white">{students.length}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-500 mb-1">Crew</p>
                      <p className="text-xl font-bold text-white">{crew.length}</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium text-slate-500 mb-1">Status</p>
                      <div className="flex items-center gap-2">
                        <div className={`w-2 h-2 rounded-full ${classData.archived ? "bg-rose-500" : "bg-emerald-500"}`}></div>
                        <span className={classData.archived ? "text-rose-400 font-medium" : "text-emerald-400 font-medium"}>
                          {classData.archived ? "Archived" : "Active"}
                        </span>
                      </div>
                    </div>
                    
                    <div>
                      <p className="text-sm font-medium text-slate-500 mb-1">Forum</p>
                      <div className="flex items-center gap-2">
                        <span className={(classData.forum_enabled !== false) ? "text-emerald-400 font-medium" : "text-rose-400 font-medium"}>
                          {(classData.forum_enabled !== false) ? "Enabled" : "Disabled"}
                        </span>
                        {!classData.archived && (
                          <button
                            onClick={handleToggleForum}
                            disabled={forumUpdating}
                            className="ml-2 px-2.5 py-1 text-xs font-medium rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 transition-colors disabled:opacity-50 border border-slate-700"
                          >
                            {forumUpdating ? "..." : (classData.forum_enabled !== false) ? "Disable" : "Enable"}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              {classData.description && (
                <div className="mt-6 pt-6 border-t border-slate-800/60">
                  <p className="text-sm font-medium text-slate-500 mb-2">Description</p>
                  <p className="text-slate-300 leading-relaxed text-sm">{classData.description}</p>
                </div>
              )}
            </motion.div>

        {/* Exam Papers */}
        <div className="bg-slate-900/40 p-6 md:p-8 rounded-2xl border border-slate-800/60 backdrop-blur-sm shadow-xl mb-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 border-b border-slate-800/60 pb-4">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <FileText className="w-5 h-5 text-indigo-400" />
              Exam Papers <span className="text-sm font-medium bg-slate-800 text-slate-300 px-2 py-0.5 rounded-full">{papers.length}</span>
            </h2>
            {!classData.archived && (
              <button
                onClick={() => setShowAddPaper((prev) => !prev)}
                className={`px-4 py-2 text-sm font-medium rounded-xl transition-all border flex items-center gap-2 ${
                  showAddPaper 
                    ? "bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700" 
                    : "bg-indigo-600/10 hover:bg-indigo-600/20 text-indigo-400 border-indigo-500/20"
                }`}
              >
                {showAddPaper ? "Cancel" : <><Plus className="w-4 h-4" /> Add Paper</>}
              </button>
            )}
          </div>

          <AnimatePresence>
            {!classData.archived && showAddPaper && (
              <motion.form 
                initial={{ opacity: 0, height: 0, mb: 0 }}
                animate={{ opacity: 1, height: 'auto', mb: 24 }}
                exit={{ opacity: 0, height: 0, mb: 0 }}
                onSubmit={handleCreatePaper} 
                className="grid grid-cols-1 md:grid-cols-4 gap-4 rounded-xl border border-indigo-500/20 bg-indigo-500/5 p-5 overflow-hidden"
              >
                <div className="md:col-span-2">
                  <label className="block text-xs font-medium text-slate-400 mb-1.5 uppercase tracking-wider">Paper Title</label>
                  <input
                    type="text"
                    placeholder="e.g., Mid-Term Exam"
                    value={newPaper.title}
                    onChange={(e) => setNewPaper({ ...newPaper, title: e.target.value })}
                    className="w-full bg-slate-900/50 border border-slate-700/50 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all placeholder:text-slate-600"
                    required
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-medium text-slate-400 mb-1.5 uppercase tracking-wider">Week No.</label>
                  <input
                    type="number"
                    placeholder="e.g., 12"
                    value={newPaper.week}
                    onChange={(e) => setNewPaper({ ...newPaper, week: e.target.value })}
                    className="w-full bg-slate-900/50 border border-slate-700/50 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all placeholder:text-slate-600"
                    min="1"
                    required
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-medium text-slate-400 mb-1.5 uppercase tracking-wider">Paper File (PDF)</label>
                  <div className="flex items-center">
                    <input
                      type="file"
                      id="newPaperFile"
                      accept="application/pdf"
                      onChange={(e) => setNewPaper({ ...newPaper, file: e.target.files?.[0] || null })}
                      className="hidden"
                      required
                    />
                    <label htmlFor="newPaperFile" className="w-full flex items-center gap-2 cursor-pointer bg-slate-900/50 border border-slate-700/50 rounded-xl px-4 py-2.5 text-slate-400 hover:text-white hover:border-slate-600 transition-all">
                      <Upload className="w-4 h-4 text-indigo-400 shrink-0" />
                      <span className="truncate text-sm">{newPaper.file ? newPaper.file.name : "Select paper file..."}</span>
                    </label>
                  </div>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-medium text-slate-400 mb-1.5 uppercase tracking-wider">Answer Sheet (Optional)</label>
                  <div className="flex items-center">
                    <input
                      type="file"
                      id="newAnswerFile"
                      accept="application/pdf"
                      onChange={(e) => setNewPaper({ ...newPaper, answerFile: e.target.files?.[0] || null })}
                      className="hidden"
                    />
                    <label htmlFor="newAnswerFile" className="w-full flex items-center gap-2 cursor-pointer bg-slate-900/50 border border-slate-700/50 rounded-xl px-4 py-2.5 text-slate-400 hover:text-white hover:border-slate-600 transition-all">
                      <Upload className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span className="truncate text-sm">{newPaper.answerFile ? newPaper.answerFile.name : "Select answer sheet..."}</span>
                    </label>
                  </div>
                </div>
                <button
                  type="submit"
                  className="md:col-span-4 mt-2 bg-indigo-600 hover:bg-indigo-500 text-white py-3 rounded-xl transition-all font-medium shadow-lg shadow-indigo-500/20"
                >
                  Create Exam Paper
                </button>
              </motion.form>
            )}
          </AnimatePresence>

          {papers.length === 0 ? (
            <div className="text-center py-12 px-4 border border-dashed border-slate-700/50 rounded-xl bg-slate-800/20">
              <FileText className="w-12 h-12 text-slate-600 mx-auto mb-3" />
              <p className="text-slate-400">
                No papers added yet.{" "}
                {!classData.archived && <span className="text-indigo-400 cursor-pointer hover:underline" onClick={() => setShowAddPaper(true)}>Add your first paper</span>}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {papers.map((paper) => (
                <div
                  key={paper._id}
                  className="border border-slate-700/50 rounded-xl p-5 bg-slate-800/30 hover:bg-slate-800/50 transition-colors"
                >
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                    <div>
                      <span className="inline-block px-2.5 py-1 bg-slate-800 text-slate-400 text-xs font-medium rounded-lg mb-2 border border-slate-700">
                        Week {paper.week || "N/A"}
                      </span>
                      <h3 className="font-bold text-white text-lg tracking-tight mb-1">
                        {paper.title}
                      </h3>
                      <div className="flex items-center gap-4 mt-3">
                        <a
                          href={`${process.env.NEXT_PUBLIC_BACKEND_API_URL}${paper.paper_url}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1.5 text-indigo-400 hover:text-indigo-300 text-sm font-medium transition-colors bg-indigo-500/10 px-3 py-1.5 rounded-lg border border-indigo-500/20"
                        >
                          <FileText className="w-4 h-4" /> View Paper
                        </a>
                        {paper.show_answersheet && paper.answersheet_url && (
                          <a
                            href={`${process.env.NEXT_PUBLIC_BACKEND_API_URL}${paper.answersheet_url}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1.5 text-emerald-400 hover:text-emerald-300 text-sm font-medium transition-colors bg-emerald-500/10 px-3 py-1.5 rounded-lg border border-emerald-500/20"
                          >
                            <CheckCircle className="w-4 h-4" /> View Answers
                          </a>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex flex-col items-end gap-3 min-w-[200px]">
                      <div className="flex items-center gap-2 bg-slate-900/50 px-3 py-2 rounded-lg border border-slate-700/50 w-full md:w-auto justify-between">
                        <span className="text-sm text-slate-400 font-medium">Visible Answers</span>
                        <button
                          onClick={() => handleToggleAnswerSheetVisibility(paper._id)}
                          disabled={toggleLoadingId === paper._id}
                          className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors focus:outline-none ${paper.show_answersheet ? 'bg-emerald-500' : 'bg-slate-600'} disabled:opacity-50`}
                        >
                          <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${paper.show_answersheet ? 'translate-x-4' : 'translate-x-1'}`} />
                        </button>
                      </div>
                      
                      {!classData.archived && (
                        <div className="flex items-center gap-2 w-full md:w-auto">
                          <button
                            onClick={() => handleEditPaper(paper._id)}
                            className="flex-1 md:flex-none px-3 py-1.5 bg-amber-500/10 text-amber-400 rounded-lg text-sm hover:bg-amber-500/20 transition border border-amber-500/20 font-medium"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDeletePaper(paper._id)}
                            className="flex-1 md:flex-none px-3 py-1.5 bg-rose-500/10 text-rose-400 rounded-lg text-sm hover:bg-rose-500/20 transition border border-rose-500/20 font-medium"
                          >
                            Delete
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <AnimatePresence>
                    {editingPaperId === paper._id && (
                      <motion.form 
                        initial={{ opacity: 0, height: 0, mt: 0 }}
                        animate={{ opacity: 1, height: 'auto', mt: 16 }}
                        exit={{ opacity: 0, height: 0, mt: 0 }}
                        onSubmit={handleSaveEditPaper} 
                        className="p-5 bg-slate-900/60 border border-amber-500/30 rounded-xl overflow-hidden"
                      >
                        <h4 className="font-semibold text-amber-400 mb-4 flex items-center gap-2">
                          <Settings className="w-4 h-4" /> Edit Paper
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs text-slate-400 mb-1">Title</label>
                            <input
                              type="text"
                              placeholder="Paper title"
                              value={editPaper.title || ""}
                              onChange={(e) => setEditPaper({ ...editPaper, title: e.target.value })}
                              className="w-full bg-slate-800/80 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-amber-500"
                              required
                            />
                          </div>
                          <div>
                            <label className="block text-xs text-slate-400 mb-1">Week</label>
                            <input
                              type="number"
                              placeholder="Week"
                              value={editPaper.week || ""}
                              onChange={(e) => setEditPaper({ ...editPaper, week: e.target.value })}
                              className="w-full bg-slate-800/80 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-amber-500"
                              min="1"
                              required
                            />
                          </div>
                          <div>
                            <label className="block text-xs text-slate-400 mb-1">Update Paper File</label>
                            <div className="flex items-center">
                              <input
                                type="file"
                                id={`editPaperFile-${paper._id}`}
                                accept="application/pdf"
                                onChange={(e) => setEditPaper({ ...editPaper, file: e.target.files?.[0] || null })}
                                className="hidden"
                              />
                              <label htmlFor={`editPaperFile-${paper._id}`} className="w-full bg-slate-800/80 border border-slate-700 rounded-lg px-3 py-2 text-slate-400 text-sm hover:text-white cursor-pointer truncate">
                                {editPaper.file ? editPaper.file.name : "Select new file..."}
                              </label>
                            </div>
                          </div>
                          <div>
                            <label className="block text-xs text-slate-400 mb-1">Update Answer Sheet</label>
                            <div className="flex items-center">
                              <input
                                type="file"
                                id={`editAnswerFile-${paper._id}`}
                                accept="application/pdf"
                                onChange={(e) => setEditPaper({ ...editPaper, answerFile: e.target.files?.[0] || null })}
                                className="hidden"
                              />
                              <label htmlFor={`editAnswerFile-${paper._id}`} className="w-full bg-slate-800/80 border border-slate-700 rounded-lg px-3 py-2 text-slate-400 text-sm hover:text-white cursor-pointer truncate">
                                {editPaper.answerFile ? editPaper.answerFile.name : "Select new file..."}
                              </label>
                            </div>
                          </div>
                        </div>
                        <div className="mt-4 flex gap-3">
                          <button
                            type="submit"
                            className="px-4 py-2 bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 rounded-lg text-sm hover:bg-emerald-600/30 transition font-medium"
                          >
                            Save Changes
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingPaperId(null)}
                            className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg text-sm hover:bg-slate-700 transition"
                          >
                            Cancel
                          </button>
                        </div>
                      </motion.form>
                    )}
                  </AnimatePresence>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Crew Members */}
        <div className="bg-slate-900/40 p-6 md:p-8 rounded-2xl border border-slate-800/60 backdrop-blur-sm shadow-xl mb-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 border-b border-slate-800/60 pb-4">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <Shield className="w-5 h-5 text-indigo-400" />
              Assigned Crew <span className="text-sm font-medium bg-slate-800 text-slate-300 px-2 py-0.5 rounded-full">{crew.length}</span>
            </h2>
            {!classData.archived && (
              <button
                onClick={() => setShowAddCrew((prev) => !prev)}
                className={`px-4 py-2 text-sm font-medium rounded-xl transition-all border flex items-center gap-2 ${
                  showAddCrew 
                    ? "bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700" 
                    : "bg-indigo-600/10 hover:bg-indigo-600/20 text-indigo-400 border-indigo-500/20"
                }`}
              >
                {showAddCrew ? "Cancel" : <><Plus className="w-4 h-4" /> Add Crew</>}
              </button>
            )}
          </div>

          <AnimatePresence>
            {!classData.archived && showAddCrew && (
              <motion.div 
                initial={{ opacity: 0, height: 0, mb: 0 }}
                animate={{ opacity: 1, height: 'auto', mb: 24 }}
                exit={{ opacity: 0, height: 0, mb: 0 }}
                className="overflow-hidden"
              >
                <div className="rounded-xl border border-indigo-500/20 bg-indigo-500/5 p-5">
                  <form onSubmit={handleCrewSearch} className="flex flex-col md:flex-row gap-3">
                    <div className="relative flex-1">
                      <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
                      <input
                        type="text"
                        placeholder="Enter Crew ID to search..."
                        value={crewSearchId}
                        onChange={(e) => setCrewSearchId(e.target.value)}
                        className="w-full bg-slate-900/50 border border-slate-700/50 rounded-xl pl-12 pr-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all placeholder:text-slate-600"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={searchingCrew}
                      className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl transition-all font-medium disabled:opacity-50 shadow-lg shadow-indigo-500/20 whitespace-nowrap"
                    >
                      {searchingCrew ? "Searching..." : "Search"}
                    </button>
                  </form>

                  {crewSearchError && (
                    <div className="mt-4 p-3 bg-rose-500/10 border border-rose-500/20 rounded-lg flex items-center gap-2 text-rose-400 text-sm">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <p>{crewSearchError}</p>
                    </div>
                  )}

                  {crewSearchResult?.crew && (
                    <motion.div 
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mt-4 rounded-xl border border-slate-700 bg-slate-800/50 p-5"
                    >
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                          <p className="font-bold text-white text-lg">{crewSearchResult.crew.name}</p>
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1 text-sm text-slate-400">
                            <span className="flex items-center gap-1.5"><Shield className="w-3.5 h-3.5" /> ID: {crewSearchResult.crew.user_id}</span>
                            <span>•</span>
                            <span>{crewSearchResult.crew.email}</span>
                            {crewSearchResult.crew.phone && (
                              <>
                                <span>•</span>
                                <span>{crewSearchResult.crew.phone}</span>
                              </>
                            )}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={handleAssignCrew}
                          disabled={assigningCrew || crewSearchResult.assigned}
                          className={`px-5 py-2.5 rounded-xl font-medium transition-all flex items-center justify-center gap-2 whitespace-nowrap ${
                            crewSearchResult.assigned 
                              ? "bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed" 
                              : "bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 border border-emerald-500/30"
                          }`}
                        >
                          {crewSearchResult.assigned 
                            ? <><CheckCircle className="w-4 h-4" /> Already Assigned</> 
                            : assigningCrew 
                              ? "Assigning..." 
                              : <><Plus className="w-4 h-4" /> Assign Crew</>}
                        </button>
                      </div>
                    </motion.div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {crew.length === 0 ? (
            <div className="text-center py-12 px-4 border border-dashed border-slate-700/50 rounded-xl bg-slate-800/20">
              <Shield className="w-12 h-12 text-slate-600 mx-auto mb-3" />
              <p className="text-slate-400">No crew members assigned to this class yet.</p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-700/50 bg-slate-800/20">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-800/50 border-b border-slate-700/50 text-slate-300 text-sm">
                    <th className="py-4 px-6 font-medium">Name</th>
                    <th className="py-4 px-6 font-medium">User ID</th>
                    <th className="py-4 px-6 font-medium">Contact</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700/50 text-sm">
                  {crew.map((member) => (
                    <tr key={member._id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-indigo-500/20 flex items-center justify-center text-indigo-400 font-bold border border-indigo-500/30">
                            {member.name.charAt(0).toUpperCase()}
                          </div>
                          <span className="font-medium text-slate-200">{member.name}</span>
                        </div>
                      </td>
                      <td className="py-4 px-6 text-slate-400 font-mono">{member.user_id}</td>
                      <td className="py-4 px-6">
                        <div className="flex flex-col gap-1 text-slate-400">
                          <span>{member.email}</span>
                          <span className="text-xs text-slate-500">{member.phone}</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Students List */}
        <div className="bg-slate-900/40 p-6 md:p-8 rounded-2xl border border-slate-800/60 backdrop-blur-sm shadow-xl">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 border-b border-slate-800/60 pb-4">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <Users className="w-5 h-5 text-indigo-400" />
              Enrolled Students <span className="text-sm font-medium bg-slate-800 text-slate-300 px-2 py-0.5 rounded-full">{students.length}</span>
            </h2>
            {!classData.archived && (
              <button
                onClick={() => setShowAddStudent((prev) => !prev)}
                className={`px-4 py-2 text-sm font-medium rounded-xl transition-all border flex items-center gap-2 ${
                  showAddStudent 
                    ? "bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700" 
                    : "bg-indigo-600/10 hover:bg-indigo-600/20 text-indigo-400 border-indigo-500/20"
                }`}
              >
                {showAddStudent ? "Cancel" : <><Plus className="w-4 h-4" /> Add Student</>}
              </button>
            )}
          </div>

          <AnimatePresence>
            {!classData.archived && showAddStudent && (
              <motion.div 
                initial={{ opacity: 0, height: 0, mb: 0 }}
                animate={{ opacity: 1, height: 'auto', mb: 24 }}
                exit={{ opacity: 0, height: 0, mb: 0 }}
                className="overflow-hidden"
              >
                <div className="rounded-xl border border-indigo-500/20 bg-indigo-500/5 p-5">
                  <form onSubmit={handleStudentSearch} className="flex flex-col md:flex-row gap-3">
                    <div className="relative flex-1">
                      <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
                      <input
                        type="text"
                        placeholder="Enter Student ID to search..."
                        value={studentSearchId}
                        onChange={(e) => setStudentSearchId(e.target.value)}
                        className="w-full bg-slate-900/50 border border-slate-700/50 rounded-xl pl-12 pr-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all placeholder:text-slate-600"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={searchingStudent}
                      className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl transition-all font-medium disabled:opacity-50 shadow-lg shadow-indigo-500/20 whitespace-nowrap"
                    >
                      {searchingStudent ? "Searching..." : "Search"}
                    </button>
                  </form>

                  {studentSearchError && (
                    <div className="mt-4 p-3 bg-rose-500/10 border border-rose-500/20 rounded-lg flex items-center gap-2 text-rose-400 text-sm">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <p>{studentSearchError}</p>
                    </div>
                  )}

                  {studentSearchResult?.student && (
                    <motion.div 
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mt-4 rounded-xl border border-slate-700 bg-slate-800/50 p-5"
                    >
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                          <p className="font-bold text-white text-lg">{studentSearchResult.student.name}</p>
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1 text-sm text-slate-400">
                            <span className="flex items-center gap-1.5"><Users className="w-3.5 h-3.5" /> ID: {studentSearchResult.student.user_id}</span>
                            <span>•</span>
                            <span>{studentSearchResult.student.email}</span>
                            {studentSearchResult.student.phone && (
                              <>
                                <span>•</span>
                                <span>{studentSearchResult.student.phone}</span>
                              </>
                            )}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={handleAssignStudent}
                          disabled={assigningStudent || studentSearchResult.assigned}
                          className={`px-5 py-2.5 rounded-xl font-medium transition-all flex items-center justify-center gap-2 whitespace-nowrap ${
                            studentSearchResult.assigned 
                              ? "bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed" 
                              : "bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 border border-emerald-500/30"
                          }`}
                        >
                          {studentSearchResult.assigned 
                            ? <><CheckCircle className="w-4 h-4" /> Already Enrolled</> 
                            : assigningStudent 
                              ? "Enrolling..." 
                              : <><Plus className="w-4 h-4" /> Enroll Student</>}
                        </button>
                      </div>
                    </motion.div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {students.length === 0 ? (
            <div className="text-center py-12 px-4 border border-dashed border-slate-700/50 rounded-xl bg-slate-800/20">
              <Users className="w-12 h-12 text-slate-600 mx-auto mb-3" />
              <p className="text-slate-400">No students enrolled in this class yet.</p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-700/50 bg-slate-800/20">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-800/50 border-b border-slate-700/50 text-slate-300 text-sm">
                    <th className="py-4 px-6 font-medium">Name</th>
                    <th className="py-4 px-6 font-medium">Student ID</th>
                    <th className="py-4 px-6 font-medium">Contact</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700/50 text-sm">
                  {students.map((student) => (
                    <tr key={student._id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center text-slate-300 font-bold border border-slate-600">
                            {student.name.charAt(0).toUpperCase()}
                          </div>
                          <span className="font-medium text-slate-200">{student.name}</span>
                        </div>
                      </td>
                      <td className="py-4 px-6 text-slate-400 font-mono">{student.user_id}</td>
                      <td className="py-4 px-6">
                        <div className="flex flex-col gap-1 text-slate-400">
                          <span>{student.email}</span>
                          <span className="text-xs text-slate-500">{student.phone}</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
