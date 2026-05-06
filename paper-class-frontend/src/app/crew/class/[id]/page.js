'use client';
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import Sidebar from "@/components/Sidebar";
import { motion, AnimatePresence } from "framer-motion";
import { BookOpen, Users, LogIn, Calendar, FileText, CheckCircle, AlertCircle, FileSpreadsheet, Search, Upload, Plus, Shield, Settings } from "lucide-react";

export default function CrewClassDetailsPage() {
  const router = useRouter();
  const params = useParams();
  const classId = params.id;

  const [loading, setLoading] = useState(true);
  const [classData, setClassData] = useState(null);
  const [students, setStudents] = useState([]);
  const [papers, setPapers] = useState([]);
  const [newPaper, setNewPaper] = useState({ title: "", week: "", file: null, answerFile: null });
  const [error, setError] = useState("");
  const [showAddPaper, setShowAddPaper] = useState(false);
  const [showAddStudent, setShowAddStudent] = useState(false);
  const [studentSearchId, setStudentSearchId] = useState("");
  const [studentSearchResult, setStudentSearchResult] = useState(null);
  const [studentSearchError, setStudentSearchError] = useState("");
  const [searchingStudent, setSearchingStudent] = useState(false);
  const [assigningStudent, setAssigningStudent] = useState(false);
  const [toggleLoadingId, setToggleLoadingId] = useState(null);
  const [editingPaperId, setEditingPaperId] = useState(null);
  const [editPaper, setEditPaper] = useState({ title: "", week: "", file: null, answerFile: null });
  const [activeMarksPaperId, setActiveMarksPaperId] = useState(null);
  const [paperMarks, setPaperMarks] = useState({});
  const [paperMarkInputs, setPaperMarkInputs] = useState({});
  const [loadingMarksPaperId, setLoadingMarksPaperId] = useState(null);
  const [savingMarkKey, setSavingMarkKey] = useState("");
  const [csvFilesByPaper, setCsvFilesByPaper] = useState({});
  const [uploadingCsvPaperId, setUploadingCsvPaperId] = useState(null);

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

  const fetchPaperMarks = async (paperId) => {
    try {
      setLoadingMarksPaperId(paperId);
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_BACKEND_API_URL}/api/tutor/papers/${paperId}/marks`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Failed to load marks");
      }

      const marks = data.marks || [];
      setPaperMarks((prev) => ({ ...prev, [paperId]: marks }));

      const inputMap = {};
      marks.forEach((item) => {
        inputMap[item.index] = item.marks ?? "";
      });
      setPaperMarkInputs((prev) => ({ ...prev, [paperId]: inputMap }));
    } catch (err) {
      alert(err.message);
    } finally {
      setLoadingMarksPaperId(null);
    }
  };

  const handleToggleMarksPanel = async (paperId) => {
    if (activeMarksPaperId === paperId) {
      setActiveMarksPaperId(null);
      return;
    }

    setActiveMarksPaperId(paperId);
    await fetchPaperMarks(paperId);
  };

  const handleMarkInputChange = (paperId, index, value) => {
    setPaperMarkInputs((prev) => ({
      ...prev,
      [paperId]: {
        ...(prev[paperId] || {}),
        [index]: value,
      },
    }));
  };

  const handleSaveSingleMark = async (paperId, index) => {
    const marks = paperMarkInputs[paperId]?.[index];
    const markNumber = Number(marks);

    if (marks === "" || !Number.isFinite(markNumber) || markNumber < 0) {
      alert("Please enter valid non-negative marks");
      return;
    }

    const key = `${paperId}:${index}`;
    try {
      setSavingMarkKey(key);
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_BACKEND_API_URL}/api/tutor/papers/${paperId}/marks`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ index, marks: markNumber }),
        }
      );

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Failed to save marks");
      }

      await fetchPaperMarks(paperId);
    } catch (err) {
      alert(err.message);
    } finally {
      setSavingMarkKey("");
    }
  };

  const handleBulkCsvUpload = async (paperId) => {
    const csvFile = csvFilesByPaper[paperId];
    if (!csvFile) {
      alert("Please choose a CSV file");
      return;
    }

    try {
      setUploadingCsvPaperId(paperId);
      const token = localStorage.getItem("token");
      const formData = new FormData();
      formData.append("file", csvFile);

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_BACKEND_API_URL}/api/tutor/papers/${paperId}/marks/bulk`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        }
      );

      const data = await response.json();
      if (!response.ok) {
        if (Array.isArray(data.errors) && data.errors.length > 0) {
          throw new Error(data.errors.join("\n"));
        }
        throw new Error(data.message || "Failed to upload CSV");
      }

      setCsvFilesByPaper((prev) => ({ ...prev, [paperId]: null }));
      await fetchPaperMarks(paperId);
    } catch (err) {
      alert(err.message);
    } finally {
      setUploadingCsvPaperId(null);
    }
  };

  const renderMarksPanelContent = (paperId) => {
    const marksRows = paperMarks[paperId] || [];

    if (loadingMarksPaperId === paperId) {
      return <p className="text-sm text-gray-600">Loading marks...</p>;
    }

    if (marksRows.length === 0) {
      return <p className="text-sm text-gray-600">No students found for this class.</p>;
    }

    return (
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-900/60 border-b border-slate-700">
              <th className="py-3 px-4 text-xs font-semibold text-slate-400 uppercase tracking-wider">Index</th>
              <th className="py-3 px-4 text-xs font-semibold text-slate-400 uppercase tracking-wider">Name</th>
              <th className="py-3 px-4 text-xs font-semibold text-slate-400 uppercase tracking-wider">Marks</th>
              <th className="py-3 px-4 text-xs font-semibold text-slate-400 uppercase tracking-wider text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {marksRows.map((row) => {
              const saveKey = `${paperId}:${row.index}`;
              return (
                <tr key={row.student_id} className="hover:bg-slate-900/40 transition-colors">
                  <td className="py-3 px-4 text-sm text-slate-300 font-medium">{row.index}</td>
                  <td className="py-3 px-4 text-sm text-slate-300">{row.name}</td>
                  <td className="py-3 px-4 text-sm">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={paperMarkInputs[paperId]?.[row.index] ?? ""}
                      onChange={(e) => handleMarkInputChange(paperId, row.index, e.target.value)}
                      className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 w-24 text-sm text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </td>
                  <td className="py-3 px-4 text-sm text-right">
                    <button
                      type="button"
                      onClick={() => handleSaveSingleMark(paperId, row.index)}
                      disabled={savingMarkKey === saveKey}
                      className="px-4 py-1.5 bg-indigo-600/20 text-indigo-400 hover:bg-indigo-600/30 border border-indigo-500/30 rounded-lg text-xs font-medium transition-colors disabled:opacity-50"
                    >
                      {savingMarkKey === saveKey ? "Saving..." : "Save"}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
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
          `${process.env.NEXT_PUBLIC_BACKEND_API_URL}/api/crew/class/${classId}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.message || "Failed to fetch class details");
        }

        setClassData(data.class);
        setStudents(data.students || []);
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
        `${process.env.NEXT_PUBLIC_BACKEND_API_URL}/api/crew/class/${classId}/students/search?studentId=${encodeURIComponent(trimmedId)}`,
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
        `${process.env.NEXT_PUBLIC_BACKEND_API_URL}/api/crew/class/${classId}/students/assign`,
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

  if (error || !classData) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-200">
        <Navbar />
        <Sidebar />
        <div className="pt-20 pl-0 md:pl-64 pr-4 md:pr-8 pb-8 flex items-center justify-center min-h-[calc(100vh-80px)]">
          <div className="bg-slate-900/40 p-12 rounded-2xl border border-slate-800/60 text-center max-w-md w-full">
            <AlertCircle className="w-16 h-16 text-rose-500 mx-auto mb-4 opacity-80" />
            <h2 className="text-xl font-bold text-white mb-2">Class Not Found</h2>
            <p className="text-slate-400 mb-6">{error || "The class you are looking for does not exist or you don't have access."}</p>
            <button
              onClick={() => router.push("/crew/dashboard")}
              className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl transition-all shadow-lg shadow-indigo-500/20 font-medium"
            >
              Back to Dashboard
            </button>
          </div>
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
            <button
              onClick={() => router.push("/crew/dashboard")}
              className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl transition-all border border-slate-700 font-medium"
            >
              Back to Dashboard
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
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
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-500 mb-1">Status</p>
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${classData.archived ? "bg-rose-500" : "bg-emerald-500"}`}></div>
                      <span className={classData.archived ? "text-rose-400 font-medium" : "text-emerald-400 font-medium"}>
                        {classData.archived ? "Archived" : "Active"}
                      </span>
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

          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-slate-900/40 rounded-2xl border border-slate-800/60 p-6 backdrop-blur-sm shadow-xl"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 border-b border-slate-800/60 pb-4">
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <FileText className="w-5 h-5 text-indigo-400" />
                Exam Papers <span className="bg-slate-800 text-slate-300 text-sm py-0.5 px-2.5 rounded-full ml-2">{papers.length}</span>
              </h2>
              {!classData.archived && (
                <button
                  onClick={() => setShowAddPaper((prev) => !prev)}
                  className={`px-4 py-2 text-sm font-medium rounded-xl transition-all flex items-center gap-2 ${
                    showAddPaper 
                      ? "bg-slate-800 text-slate-300 hover:bg-slate-700" 
                      : "bg-indigo-600 text-white hover:bg-indigo-500 shadow-lg shadow-indigo-500/20"
                  }`}
                >
                  {showAddPaper ? "Cancel" : <><Plus className="w-4 h-4" /> Add Paper</>}
                </button>
              )}
            </div>

            <AnimatePresence>
              {!classData.archived && showAddPaper && (
                <motion.form 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  onSubmit={handleCreatePaper} 
                  className="mb-8 p-5 bg-slate-800/30 border border-slate-700/50 rounded-xl space-y-4"
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <input
                      type="text"
                      placeholder="Paper title"
                      value={newPaper.title}
                      onChange={(e) => setNewPaper({ ...newPaper, title: e.target.value })}
                      className="bg-slate-900/50 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      required
                    />
                    <input
                      type="number"
                      placeholder="Week Number"
                      value={newPaper.week}
                      onChange={(e) => setNewPaper({ ...newPaper, week: e.target.value })}
                      className="bg-slate-900/50 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      min="1"
                      required
                    />
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-slate-900/50 border border-slate-700 rounded-xl p-3 flex flex-col justify-center">
                      <label className="text-xs font-medium text-slate-400 mb-2 block">Upload Question Paper (PDF)</label>
                      <input
                        type="file"
                        accept="application/pdf"
                        onChange={(e) => setNewPaper({ ...newPaper, file: e.target.files?.[0] || null })}
                        className="text-sm text-slate-300 file:mr-4 file:py-1.5 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-indigo-500/10 file:text-indigo-400 hover:file:bg-indigo-500/20 cursor-pointer"
                        required
                      />
                    </div>
                    <div className="bg-slate-900/50 border border-slate-700 rounded-xl p-3 flex flex-col justify-center">
                      <label className="text-xs font-medium text-slate-400 mb-2 block">Upload Answer Sheet (Optional)</label>
                      <input
                        type="file"
                        accept="application/pdf"
                        onChange={(e) => setNewPaper({ ...newPaper, answerFile: e.target.files?.[0] || null })}
                        className="text-sm text-slate-300 file:mr-4 file:py-1.5 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-emerald-500/10 file:text-emerald-400 hover:file:bg-emerald-500/20 cursor-pointer"
                      />
                    </div>
                  </div>
                  
                  <div className="flex justify-end pt-2">
                    <button
                      type="submit"
                      className="px-5 py-2.5 bg-indigo-600 text-white rounded-xl hover:bg-indigo-500 transition-colors font-medium shadow-lg shadow-indigo-500/20 text-sm"
                    >
                      Create Paper
                    </button>
                  </div>
                </motion.form>
              )}
            </AnimatePresence>

            {papers.length === 0 ? (
              <div className="text-center py-12 px-4 border-2 border-dashed border-slate-800/60 rounded-xl">
                <FileText className="w-12 h-12 text-slate-700 mx-auto mb-3" />
                <p className="text-slate-400">No exam papers added yet.</p>
                {!classData.archived && (
                  <button onClick={() => setShowAddPaper(true)} className="mt-4 text-indigo-400 text-sm font-medium hover:text-indigo-300">
                    + Add your first paper
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                {papers.map((paper, idx) => (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    key={paper._id}
                    className="border border-slate-700/50 rounded-xl overflow-hidden bg-slate-800/30"
                  >
                    <div className="p-5">
                      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-3 mb-1">
                            <span className="px-2.5 py-0.5 rounded-md bg-indigo-500/10 text-indigo-400 text-[10px] font-bold uppercase tracking-wider border border-indigo-500/20">
                              Week {paper.week || "N/A"}
                            </span>
                          </div>
                          <h3 className="font-bold text-lg text-white mb-2">{paper.title}</h3>
                          
                          <div className="flex flex-wrap items-center gap-3 mt-3">
                            {paper.paper_url && (
                              <a
                                href={`${process.env.NEXT_PUBLIC_BACKEND_API_URL}${paper.paper_url}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-400 hover:text-blue-300 bg-blue-500/10 px-3 py-1.5 rounded-lg border border-blue-500/20 transition-colors"
                              >
                                <FileText className="w-3.5 h-3.5" /> View Paper
                              </a>
                            )}
                            {paper.answersheet_url && (
                              <a
                                href={`${process.env.NEXT_PUBLIC_BACKEND_API_URL}${paper.answersheet_url}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400 hover:text-emerald-300 bg-emerald-500/10 px-3 py-1.5 rounded-lg border border-emerald-500/20 transition-colors"
                              >
                                <CheckCircle className="w-3.5 h-3.5" /> Answer Sheet
                              </a>
                            )}
                          </div>
                        </div>

                        {!classData.archived && (
                          <div className="flex flex-col items-end gap-3 w-full md:w-auto mt-4 md:mt-0 pt-4 md:pt-0 border-t md:border-t-0 border-slate-700/50">
                            <div className="flex items-center gap-2 mb-2 w-full md:justify-end">
                              <label className="relative inline-flex items-center cursor-pointer">
                                <input 
                                  type="checkbox" 
                                  className="sr-only peer"
                                  checked={paper.show_answersheet || false}
                                  onChange={() => handleToggleAnswerSheetVisibility(paper._id)}
                                  disabled={toggleLoadingId === paper._id}
                                />
                                <div className="w-9 h-5 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-500"></div>
                                <span className="ml-3 text-xs font-medium text-slate-300">Show Answers</span>
                              </label>
                            </div>
                            
                            <div className="flex items-center gap-2 w-full md:justify-end">
                              <button
                                onClick={() => handleToggleMarksPanel(paper._id)}
                                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors border flex-1 md:flex-none ${
                                  activeMarksPaperId === paper._id 
                                    ? "bg-slate-700 text-white border-slate-600" 
                                    : "bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700"
                                }`}
                              >
                                {activeMarksPaperId === paper._id ? "Close Marks" : "Manage Marks"}
                              </button>
                              <button
                                onClick={() => handleEditPaper(paper._id)}
                                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 rounded-lg text-xs font-medium transition-colors"
                              >
                                Edit
                              </button>
                              <button
                                onClick={() => handleDeletePaper(paper._id)}
                                className="px-3 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 rounded-lg text-xs font-medium transition-colors"
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    <AnimatePresence>
                      {editingPaperId === paper._id && (
                        <motion.div 
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="bg-slate-900/60 p-5 border-t border-slate-700/50"
                        >
                          <form onSubmit={handleSaveEditPaper} className="space-y-4">
                            <h4 className="text-sm font-semibold text-white mb-3">Edit Paper Details</h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <div>
                                <label className="block text-xs font-medium text-slate-400 mb-1">Title</label>
                                <input
                                  type="text"
                                  value={editPaper.title || ""}
                                  onChange={(e) => setEditPaper({ ...editPaper, title: e.target.value })}
                                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                                  required
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-medium text-slate-400 mb-1">Week</label>
                                <input
                                  type="number"
                                  value={editPaper.week || ""}
                                  onChange={(e) => setEditPaper({ ...editPaper, week: e.target.value })}
                                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                                  min="1"
                                  required
                                />
                              </div>
                            </div>
                            
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                              <div className="bg-slate-800/50 rounded-lg p-3 border border-slate-700/50">
                                <label className="block text-xs font-medium text-slate-400 mb-2">Replace Question Paper (Optional)</label>
                                <input
                                  type="file"
                                  accept="application/pdf"
                                  onChange={(e) => setEditPaper({ ...editPaper, file: e.target.files?.[0] || null })}
                                  className="text-xs text-slate-300 w-full"
                                />
                              </div>
                              <div className="bg-slate-800/50 rounded-lg p-3 border border-slate-700/50">
                                <label className="block text-xs font-medium text-slate-400 mb-2">Replace Answer Sheet (Optional)</label>
                                <input
                                  type="file"
                                  accept="application/pdf"
                                  onChange={(e) => setEditPaper({ ...editPaper, answerFile: e.target.files?.[0] || null })}
                                  className="text-xs text-slate-300 w-full"
                                />
                              </div>
                            </div>
                            
                            <div className="flex justify-end gap-2 pt-2">
                              <button
                                type="button"
                                onClick={() => setEditingPaperId(null)}
                                className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded-lg text-sm transition-colors"
                              >
                                Cancel
                              </button>
                              <button
                                type="submit"
                                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-sm transition-colors"
                              >
                                Save Changes
                              </button>
                            </div>
                          </form>
                        </motion.div>
                      )}

                      {activeMarksPaperId === paper._id && (
                        <motion.div 
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="bg-slate-900/80 p-5 border-t border-slate-700/50"
                        >
                          <div className="mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <h3 className="font-semibold text-white flex items-center gap-2">
                              <Shield className="w-4 h-4 text-emerald-400" /> Student Marks
                            </h3>
                            
                            <div className="flex flex-col sm:flex-row items-center gap-3 bg-slate-800/80 p-2 rounded-xl border border-slate-700/50">
                              <input
                                type="file"
                                accept=".csv"
                                onChange={(e) => setCsvFilesByPaper(prev => ({...prev, [paper._id]: e.target.files[0]}))}
                                className="text-xs text-slate-400 w-full max-w-[200px]"
                              />
                              <button
                                onClick={() => handleBulkCsvUpload(paper._id)}
                                disabled={uploadingCsvPaperId === paper._id || !csvFilesByPaper[paper._id]}
                                className="w-full sm:w-auto px-4 py-1.5 bg-emerald-600/20 text-emerald-400 hover:bg-emerald-600/30 hover:text-emerald-300 border border-emerald-500/30 rounded-lg text-xs font-medium transition-colors disabled:opacity-50 whitespace-nowrap"
                              >
                                {uploadingCsvPaperId === paper._id ? "Uploading..." : "Upload CSV"}
                              </button>
                            </div>
                          </div>
                          
                          <div className="bg-slate-950 rounded-xl border border-slate-800/60 overflow-hidden">
                            {renderMarksPanelContent(paper._id)}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-slate-900/40 rounded-2xl border border-slate-800/60 p-6 backdrop-blur-sm shadow-xl"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 border-b border-slate-800/60 pb-4">
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <Users className="w-5 h-5 text-indigo-400" />
                Students <span className="bg-slate-800 text-slate-300 text-sm py-0.5 px-2.5 rounded-full ml-2">{students.length}</span>
              </h2>
              {!classData.archived && (
                <button
                  onClick={() => setShowAddStudent((prev) => !prev)}
                  className={`px-4 py-2 text-sm font-medium rounded-xl transition-all flex items-center gap-2 ${
                    showAddStudent 
                      ? "bg-slate-800 text-slate-300 hover:bg-slate-700" 
                      : "bg-indigo-600 text-white hover:bg-indigo-500 shadow-lg shadow-indigo-500/20"
                  }`}
                >
                  {showAddStudent ? "Cancel" : <><Plus className="w-4 h-4" /> Add Student</>}
                </button>
              )}
            </div>

            <AnimatePresence>
              {!classData.archived && showAddStudent && (
                <motion.div 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mb-8"
                >
                  <div className="bg-slate-800/30 border border-slate-700/50 rounded-xl p-5">
                    <form onSubmit={handleStudentSearch} className="flex flex-col md:flex-row gap-3">
                      <div className="relative flex-1">
                        <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                        <input
                          type="text"
                          placeholder="Enter student ID to search..."
                          value={studentSearchId}
                          onChange={(e) => setStudentSearchId(e.target.value)}
                          className="w-full bg-slate-900/50 border border-slate-700 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={searchingStudent || !studentSearchId.trim()}
                        className="px-6 py-2.5 bg-indigo-600 text-white rounded-xl hover:bg-indigo-500 transition-colors disabled:opacity-50 text-sm font-medium whitespace-nowrap shadow-lg shadow-indigo-500/20"
                      >
                        {searchingStudent ? "Searching..." : "Search Student"}
                      </button>
                    </form>

                    {studentSearchError && (
                      <div className="mt-4 p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl flex items-center gap-2 text-rose-400 text-sm">
                        <AlertCircle className="w-4 h-4" />
                        {studentSearchError}
                      </div>
                    )}

                    {studentSearchResult?.student && (
                      <motion.div 
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="mt-4 p-4 bg-slate-900/60 border border-indigo-500/30 rounded-xl"
                      >
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                          <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-full bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-lg font-bold text-indigo-400">
                              {studentSearchResult.student.name.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <p className="font-semibold text-white">{studentSearchResult.student.name}</p>
                              <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1">
                                <p className="text-xs text-slate-400">ID: <span className="text-slate-300">{studentSearchResult.student.user_id}</span></p>
                                <p className="text-xs text-slate-400">Email: <span className="text-slate-300">{studentSearchResult.student.email}</span></p>
                                {studentSearchResult.student.phone && (
                                  <p className="text-xs text-slate-400">Phone: <span className="text-slate-300">{studentSearchResult.student.phone}</span></p>
                                )}
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={handleAssignStudent}
                            disabled={assigningStudent || studentSearchResult.assigned}
                            className={`px-5 py-2 rounded-xl text-sm font-medium transition-all flex items-center gap-2 whitespace-nowrap ${
                              studentSearchResult.assigned
                                ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 cursor-default"
                                : "bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/20"
                            }`}
                          >
                            {studentSearchResult.assigned 
                              ? <><CheckCircle className="w-4 h-4" /> Assigned</> 
                              : assigningStudent 
                                ? "Assigning..." 
                                : "Assign to Class"}
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {students.length === 0 ? (
              <div className="text-center py-12 px-4 border-2 border-dashed border-slate-800/60 rounded-xl">
                <Users className="w-12 h-12 text-slate-700 mx-auto mb-3" />
                <p className="text-slate-400">No students enrolled yet.</p>
                {!classData.archived && (
                  <button onClick={() => setShowAddStudent(true)} className="mt-4 text-indigo-400 text-sm font-medium hover:text-indigo-300">
                    + Add your first student
                  </button>
                )}
              </div>
            ) : (
              <div className="overflow-hidden border border-slate-700/50 rounded-xl bg-slate-800/20">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-900/60 border-b border-slate-700">
                        <th className="py-3 px-4 text-xs font-semibold text-slate-400 uppercase tracking-wider">Student Name</th>
                        <th className="py-3 px-4 text-xs font-semibold text-slate-400 uppercase tracking-wider">User ID</th>
                        <th className="py-3 px-4 text-xs font-semibold text-slate-400 uppercase tracking-wider">Email</th>
                        <th className="py-3 px-4 text-xs font-semibold text-slate-400 uppercase tracking-wider">Phone</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {students.map((student) => (
                        <tr key={student._id || student.user_id} className="hover:bg-slate-900/40 transition-colors">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-xs font-bold text-indigo-400">
                                {student.name.charAt(0).toUpperCase()}
                              </div>
                              <span className="text-sm font-medium text-slate-200">{student.name}</span>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-sm text-slate-400 font-mono">{student.user_id}</td>
                          <td className="py-3 px-4 text-sm text-slate-400">{student.email}</td>
                          <td className="py-3 px-4 text-sm text-slate-400">{student.phone || "-"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </div>
      </main>
    </div>
  );
}
