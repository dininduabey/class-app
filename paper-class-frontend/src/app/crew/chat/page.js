'use client';
import { Fragment, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import Sidebar from "@/components/Sidebar";
import { motion, AnimatePresence } from "framer-motion";
import { MessageSquare, Send, Image as ImageIcon, X, Search, UserCircle2, AlertCircle, Paperclip } from "lucide-react";

export default function CrewChatPage() {
  const router = useRouter();
  const [currentUserId, setCurrentUserId] = useState("");
  const [studentId, setStudentId] = useState("");
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messageInput, setMessageInput] = useState("");
  const [selectedImage, setSelectedImage] = useState(null);
  const [selectedImagePreview, setSelectedImagePreview] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const imageInputRef = useRef(null);

  useEffect(() => {
    if (!selectedImage) {
      setSelectedImagePreview("");
      return;
    }

    const previewUrl = URL.createObjectURL(selectedImage);
    setSelectedImagePreview(previewUrl);

    return () => {
      URL.revokeObjectURL(previewUrl);
    };
  }, [selectedImage]);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      router.push("/login");
      return;
    }

    try {
      const payload = JSON.parse(atob(token.split(".")[1]));
      setCurrentUserId(payload.id || "");
    } catch {
      setCurrentUserId("");
    }
  }, [router]);

  const formatMessageTime = (dateString) => {
    return new Date(dateString).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit"
    });
  };

  const formatMessageDate = (dateString) => {
    const messageDate = new Date(dateString);
    const now = new Date();

    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfMessageDay = new Date(
      messageDate.getFullYear(),
      messageDate.getMonth(),
      messageDate.getDate()
    );

    const differenceInMs = startOfToday.getTime() - startOfMessageDay.getTime();
    const dayDifference = Math.floor(differenceInMs / (1000 * 60 * 60 * 24));

    if (dayDifference === 0) {
      return "Today";
    }

    if (dayDifference === 1) {
      return "Yesterday";
    }

    return messageDate.toLocaleDateString([], {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
  };

  const handleSearchStudent = async () => {
    setError("");
    setSelectedStudent(null);
    setMessages([]);

    const trimmedId = studentId.trim();
    if (!trimmedId) {
      setError("Student ID is required");
      return;
    }

    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_BACKEND_API_URL}/api/chat/crew/search?studentId=${encodeURIComponent(trimmedId)}`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Failed to find student");
      }

      setSelectedStudent(data.student);
      await loadHistory(data.student._id);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const loadHistory = async (userId) => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_BACKEND_API_URL}/api/chat/${userId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Failed to load history");
      }

      setMessages(data.messages || []);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSendMessage = async () => {
    const content = messageInput.trim();
    if ((!content && !selectedImage) || !selectedStudent) return;

    try {
      const token = localStorage.getItem("token");
      const formData = new FormData();
      formData.append("receiverId", selectedStudent._id);
      if (content) {
        formData.append("content", content);
      }
      if (selectedImage) {
        formData.append("image", selectedImage);
      }

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_BACKEND_API_URL}/api/chat/send`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`
          },
          body: formData
        }
      );

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Failed to send message");
      }

      setMessages((prev) => [...prev, data.data]);
      setMessageInput("");
      setSelectedImage(null);
      if (imageInputRef.current) {
        imageInputRef.current.value = "";
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const handleRemoveSelectedImage = () => {
    setSelectedImage(null);
    if (imageInputRef.current) {
      imageInputRef.current.value = "";
    }
  };

  let chatContent = (
    <div className="bg-slate-900/40 border border-slate-800/60 rounded-2xl shadow-xl p-12 backdrop-blur-sm flex flex-col items-center justify-center text-center h-full">
      <div className="w-16 h-16 bg-slate-800/50 rounded-2xl flex items-center justify-center mb-4">
        <MessageSquare className="w-8 h-8 text-slate-500" />
      </div>
      <p className="text-slate-400 font-medium">Search a student ID to start a chat.</p>
    </div>
  );

  if (loading) {
    chatContent = (
      <div className="bg-slate-900/40 border border-slate-800/60 rounded-2xl shadow-xl p-12 backdrop-blur-sm h-full flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin"></div>
      </div>
    );
  } else if (selectedStudent) {
    chatContent = (
      <div className="bg-slate-900/40 border border-slate-800/60 rounded-2xl shadow-xl p-4 md:p-6 h-full flex flex-col min-h-0 backdrop-blur-sm">
        <div className="mb-4 pb-4 border-b border-slate-800/60 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
            <UserCircle2 className="w-7 h-7 text-indigo-400" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white tracking-tight">{selectedStudent.name}</h2>
            <p className="text-sm text-slate-400">{selectedStudent.email}</p>
          </div>
        </div>

        <div className="rounded-xl p-4 flex-1 min-h-0 overflow-y-auto mb-4 space-y-4 pr-2 custom-scrollbar">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-500">
              <MessageSquare className="w-12 h-12 mb-3 opacity-20" />
              <p>No messages yet. Say hello!</p>
            </div>
          ) : (
            messages.map((msg, index) => {
              const currentDateLabel = formatMessageDate(msg.createdAt);
              const previousMessage = index > 0 ? messages[index - 1] : null;
              const previousDateLabel = previousMessage ? formatMessageDate(previousMessage.createdAt) : "";
              const showDateSeparator = index === 0 || currentDateLabel !== previousDateLabel;
              const isCurrentUser = String(msg.sender) === currentUserId;
              const hasImage = Boolean(msg.imageUrl);

              return (
                <Fragment key={msg._id}>
                  {showDateSeparator && (
                    <div className="flex justify-center my-6">
                      <span className="text-[11px] px-3 py-1 rounded-full bg-slate-800/60 text-slate-400 font-medium uppercase tracking-wider border border-slate-700/50">
                        {currentDateLabel}
                      </span>
                    </div>
                  )}

                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex ${isCurrentUser ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[85%] md:max-w-[75%] px-5 py-3.5 shadow-md relative backdrop-blur-sm ${
                        isCurrentUser
                          ? "bg-gradient-to-br from-indigo-600 to-indigo-700 text-white rounded-2xl rounded-tr-sm shadow-indigo-500/20 border border-indigo-500/50"
                          : "bg-slate-800/80 border border-slate-700/60 text-slate-200 rounded-2xl rounded-tl-sm shadow-black/20"
                      }`}
                    >
                      {hasImage && (
                        <div className="mb-2 overflow-hidden rounded-xl bg-slate-900/50">
                          <img
                            src={`${process.env.NEXT_PUBLIC_BACKEND_API_URL}${msg.imageUrl}`}
                            alt="Chat attachment"
                            className="max-h-64 w-auto object-cover hover:scale-105 transition-transform duration-300"
                          />
                        </div>
                      )}
                      {msg.content && (
                        <p className="text-[15px] whitespace-pre-wrap break-words leading-relaxed">{msg.content}</p>
                      )}
                      <p
                        className={`mt-1.5 text-[10px] text-right font-medium ${
                          isCurrentUser ? "text-indigo-200" : "text-slate-500"
                        }`}
                      >
                        {formatMessageTime(msg.createdAt)}
                      </p>
                    </div>
                  </motion.div>
                </Fragment>
              );
            })
          )}
        </div>

        <div className="space-y-3 pt-4 border-t border-slate-800/60 mt-auto">
          <AnimatePresence>
            {selectedImage && (
              <motion.div 
                initial={{ opacity: 0, y: 10, height: 0 }}
                animate={{ opacity: 1, y: 0, height: 'auto' }}
                exit={{ opacity: 0, y: 10, height: 0 }}
                className="border border-slate-700 rounded-xl bg-slate-800/50 px-4 py-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 overflow-hidden">
                    <div className="w-8 h-8 rounded-lg bg-indigo-500/20 flex items-center justify-center shrink-0">
                      <ImageIcon className="w-4 h-4 text-indigo-400" />
                    </div>
                    <p className="font-medium text-sm text-slate-300 truncate">{selectedImage.name}</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleRemoveSelectedImage}
                    className="text-slate-500 hover:text-rose-400 transition-colors p-1 rounded-lg hover:bg-slate-700/50"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                {selectedImagePreview && (
                  <div className="mt-3 rounded-lg overflow-hidden border border-slate-700 bg-slate-900/50 w-fit">
                    <img
                      src={selectedImagePreview}
                      alt="Selected attachment"
                      className="max-h-32 w-auto object-cover"
                    />
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
          
          <div className="flex items-end gap-2 relative">
            <input
              type="file"
              accept="image/*"
              ref={imageInputRef}
              onChange={(e) => setSelectedImage(e.target.files?.[0] || null)}
              className="hidden"
            />
            
            <div className="flex-1 bg-slate-800/50 border border-slate-700 focus-within:border-indigo-500 rounded-2xl flex items-end p-1 transition-colors relative shadow-inner">
              <button
                type="button"
                onClick={() => imageInputRef.current?.click()}
                className="p-2.5 text-slate-400 hover:text-indigo-400 hover:bg-indigo-500/10 rounded-xl transition-colors mb-0.5"
                title="Attach image"
              >
                <Paperclip className="w-5 h-5" />
              </button>
              
              <textarea
                placeholder="Type your message..."
                value={messageInput}
                onChange={(e) => setMessageInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage();
                  }
                }}
                rows={1}
                className="flex-1 bg-transparent px-2 py-3 text-sm text-slate-200 placeholder:text-slate-500 focus:outline-none resize-none max-h-32 custom-scrollbar"
                style={{ minHeight: '44px' }}
              />
            </div>
            
            <button
              onClick={handleSendMessage}
              disabled={!messageInput.trim() && !selectedImage}
              className="p-3.5 bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 text-white rounded-2xl transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-indigo-500/30 mb-1 shrink-0 group-focus-within:scale-105"
            >
              <Send className="w-5 h-5 ml-0.5" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 flex flex-col">
      <Navbar />
      <div className="flex flex-1 overflow-hidden pt-20">
        <Sidebar />
        <main className="flex-1 md:pl-64 flex flex-col h-[calc(100vh-80px)] overflow-hidden">
          <div className="p-4 md:p-6 flex-1 flex flex-col min-h-0 max-w-6xl w-full mx-auto">
            <motion.div 
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-slate-900/40 border border-slate-800/60 rounded-2xl shadow-xl p-5 mb-6 backdrop-blur-sm shrink-0"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-gradient-to-br from-indigo-500 to-cyan-500 rounded-2xl shadow-lg shadow-indigo-500/20 border border-white/10">
                    <MessageSquare className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h1 className="text-xl md:text-2xl font-bold text-white tracking-tight">Crew Chat</h1>
                    <p className="text-sm text-slate-400 mt-0.5">Manage your student communications</p>
                  </div>
                </div>
                
                <div className="flex-1 w-full md:max-w-md">
                  <div className="relative flex items-center">
                    <Search className="w-4 h-4 absolute left-3 text-slate-500" />
                    <input
                      type="text"
                      placeholder="Search student ID..."
                      value={studentId}
                      onChange={(e) => setStudentId(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleSearchStudent()}
                      className="w-full pl-9 pr-24 py-2.5 bg-slate-800/50 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all"
                    />
                    <button
                      onClick={handleSearchStudent}
                      className="absolute right-1 px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium rounded-lg transition-all"
                    >
                      Search
                    </button>
                  </div>
                </div>
              </div>
              
              <AnimatePresence>
                {error && (
                  <motion.div 
                    initial={{ opacity: 0, height: 0, mt: 0 }}
                    animate={{ opacity: 1, height: 'auto', mt: 16 }}
                    exit={{ opacity: 0, height: 0, mt: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl flex items-center gap-2 text-rose-400 text-sm">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <p>{error}</p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>

            <motion.div 
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.1 }}
              className="flex-1 min-h-0"
            >
              {chatContent}
            </motion.div>
          </div>
        </main>
      </div>
    </div>
  );
}
