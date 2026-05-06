'use client';
import { Fragment, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import Sidebar from "@/components/Sidebar";
import { motion, AnimatePresence } from "framer-motion";
import { MessageSquare, Send, Image as ImageIcon, X, UserCircle2, Search } from "lucide-react";

export default function StudentChatPage() {
  const router = useRouter();
  const [currentUserId, setCurrentUserId] = useState("");
  const [crewList, setCrewList] = useState([]);
  const [selectedCrewId, setSelectedCrewId] = useState("");
  const [selectedCrew, setSelectedCrew] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messageInput, setMessageInput] = useState("");
  const [selectedImage, setSelectedImage] = useState(null);
  const [selectedImagePreview, setSelectedImagePreview] = useState("");
  const [loading, setLoading] = useState(true);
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
    const fetchCrew = async () => {
      try {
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

        const response = await fetch(
          `${process.env.NEXT_PUBLIC_BACKEND_API_URL}/api/chat/student/crew`,
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.message || "Failed to fetch crew" );
        }

        setCrewList(data.crew || []);
        if ((data.crew || []).length > 0) {
          setSelectedCrewId(data.crew[0]._id);
          setSelectedCrew(data.crew[0]);
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchCrew();
  }, [router]);

  useEffect(() => {
    const loadHistory = async () => {
      if (!selectedCrewId) {
        setMessages([]);
        return;
      }

      try {
        const token = localStorage.getItem("token");
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_BACKEND_API_URL}/api/chat/${selectedCrewId}`,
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

    loadHistory();
  }, [selectedCrewId]);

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

  const handleSelectCrew = (crewId) => {
    setSelectedCrewId(crewId);
    const crewMember = crewList.find((c) => c._id === crewId);
    setSelectedCrew(crewMember || null);
  };

  const handleSendMessage = async () => {
    const content = messageInput.trim();
    if ((!content && !selectedImage) || !selectedCrewId) return;

    try {
      const token = localStorage.getItem("token");
      const formData = new FormData();
      formData.append("receiverId", selectedCrewId);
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

  let crewListContent;
  if (loading) {
    crewListContent = (
      <div className="flex items-center justify-center h-full">
        <div className="w-8 h-8 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin"></div>
      </div>
    );
  } else if (crewList.length === 0) {
    crewListContent = (
      <div className="p-6 text-center text-slate-500 flex flex-col items-center">
        <UserCircle2 className="w-12 h-12 mb-3 text-slate-700" />
        <p>No crew members available.</p>
      </div>
    );
  } else {
    crewListContent = (
      <div className="p-3 space-y-2">
        {crewList.map((crew, idx) => {
          const isSelected = crew._id === selectedCrewId;
          return (
            <motion.button
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              key={crew._id}
              type="button"
              onClick={() => handleSelectCrew(crew._id)}
              className={`w-full text-left rounded-xl p-3 flex items-center gap-3 transition-all ${
                isSelected
                  ? "bg-indigo-600 border border-indigo-500/50 shadow-lg shadow-indigo-500/20"
                  : "bg-slate-900/40 border border-slate-800/60 hover:bg-slate-800 hover:border-slate-700"
              }`}
            >
              <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                isSelected ? "bg-white/20 text-white" : "bg-slate-800 text-slate-400"
              }`}>
                {crew.name.charAt(0).toUpperCase()}
              </div>
              <div className="overflow-hidden">
                <p className={`font-medium truncate ${isSelected ? "text-white" : "text-slate-200"}`}>{crew.name}</p>
                <p className={`text-xs truncate ${isSelected ? "text-indigo-200" : "text-slate-500"}`}>{crew.user_id}</p>
              </div>
            </motion.button>
          );
        })}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200">
      <Navbar />
      <Sidebar />
      <main className="pt-20 pl-0 md:pl-64 h-screen flex flex-col p-4 md:p-6 max-w-7xl mx-auto w-full">
        <div className="flex items-center justify-between mb-8 shrink-0 mt-4">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl shadow-lg shadow-indigo-500/20 border border-white/10">
              <MessageSquare className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-white tracking-tight">Messages</h1>
              <p className="text-sm text-slate-400 mt-1">Chat with your tutors and crew members</p>
            </div>
          </div>
        </div>

        {error && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="shrink-0 mb-4 bg-rose-500/10 border border-rose-500/20 text-rose-400 px-4 py-3 rounded-xl flex items-center gap-3"
          >
            {error}
          </motion.div>
        )}

        <div className="bg-slate-900/40 rounded-2xl border border-slate-800/60 shadow-xl overflow-hidden flex-1 min-h-0 backdrop-blur-sm flex flex-col md:flex-row">
          
          {/* Sidebar / User List */}
          <aside className="w-full md:w-80 border-b md:border-b-0 md:border-r border-slate-800/60 flex flex-col bg-slate-950/50 min-h-[30vh] md:min-h-0 shrink-0">
            <div className="p-4 border-b border-slate-800/60 bg-slate-900/40 backdrop-blur-md sticky top-0 z-10 flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                <input 
                  type="text" 
                  placeholder="Search crew..." 
                  className="w-full bg-slate-800 border border-slate-700/50 rounded-lg pl-9 pr-3 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all"
                />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto custom-scrollbar">
              {crewListContent}
            </div>
          </aside>

          {/* Chat Area */}
          <section className="flex-1 flex flex-col min-h-[50vh] md:min-h-0 relative">
            {selectedCrew ? (
              <>
                <div className="p-4 border-b border-slate-800/60 bg-slate-900/60 backdrop-blur-md sticky top-0 z-10 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-indigo-500/20 flex items-center justify-center text-indigo-400 font-bold border border-indigo-500/30">
                    {selectedCrew.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h2 className="font-semibold text-white">{selectedCrew.name}</h2>
                    <p className="text-xs text-emerald-400 flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-emerald-500"></span> Online
                    </p>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6 custom-scrollbar bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-900/40 via-slate-950/20 to-slate-950/80">
                  {messages.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-slate-500 opacity-60">
                      <MessageSquare className="w-16 h-16 mb-4 text-slate-700" />
                      <p>Start a conversation with {selectedCrew.name}</p>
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
                            <div className="flex justify-center my-6 sticky top-2 z-0">
                              <span className="text-xs px-3 py-1 rounded-full bg-slate-800/80 border border-slate-700/50 text-slate-400 backdrop-blur-sm shadow-sm">
                                {currentDateLabel}
                              </span>
                            </div>
                          )}

                          <motion.div 
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className={`flex ${isCurrentUser ? "justify-end" : "justify-start"} group`}
                          >
                            <div
                              className={`max-w-[85%] md:max-w-[70%] px-5 py-3.5 shadow-md relative backdrop-blur-sm ${
                                isCurrentUser
                                  ? "bg-gradient-to-br from-indigo-600 to-indigo-700 text-white rounded-2xl rounded-tr-sm shadow-indigo-500/20 border border-indigo-500/50"
                                  : "bg-slate-800/80 border border-slate-700/60 text-slate-200 rounded-2xl rounded-tl-sm shadow-black/20"
                              }`}
                            >
                              {hasImage && (
                                <div className="mb-2 rounded-xl overflow-hidden border border-white/10">
                                  <img
                                    src={`${process.env.NEXT_PUBLIC_BACKEND_API_URL}${msg.imageUrl}`}
                                    alt="Sent in chat"
                                    className="max-h-64 w-auto object-cover hover:scale-105 transition-transform duration-500"
                                  />
                                </div>
                              )}
                              {msg.content && (
                                <p className="text-sm md:text-[15px] whitespace-pre-wrap break-words leading-relaxed">{msg.content}</p>
                              )}
                              <div
                                className={`mt-1.5 flex items-center justify-end gap-1 text-[11px] font-medium ${
                                  isCurrentUser ? "text-indigo-200/80" : "text-slate-500"
                                }`}
                              >
                                {formatMessageTime(msg.createdAt)}
                                {isCurrentUser && (
                                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
                                )}
                              </div>
                            </div>
                          </motion.div>
                        </Fragment>
                      );
                    })
                  )}
                </div>

                <div className="p-4 border-t border-slate-800/60 bg-slate-900/60 backdrop-blur-md">
                  <AnimatePresence>
                    {selectedImage && (
                      <motion.div 
                        initial={{ opacity: 0, y: 10, height: 0 }}
                        animate={{ opacity: 1, y: 0, height: 'auto' }}
                        exit={{ opacity: 0, y: 10, height: 0 }}
                        className="mb-3"
                      >
                        <div className="inline-block relative group border border-slate-700/50 rounded-xl bg-slate-800/50 p-2 pr-8 backdrop-blur-sm">
                          <div className="flex items-center gap-3">
                            {selectedImagePreview && (
                              <img
                                src={selectedImagePreview}
                                alt="Selected attachment"
                                className="h-12 w-12 object-cover rounded-lg border border-slate-700"
                              />
                            )}
                            <p className="font-medium text-xs text-slate-300 truncate max-w-[150px]">{selectedImage.name}</p>
                          </div>
                          <button
                            type="button"
                            onClick={handleRemoveSelectedImage}
                            className="absolute top-1/2 -translate-y-1/2 right-2 p-1 bg-slate-700/50 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 rounded-full transition-colors"
                            title="Remove file"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <div className="flex gap-2 items-end">
                    <input
                      type="file"
                      accept="image/*"
                      ref={imageInputRef}
                      onChange={(e) => setSelectedImage(e.target.files?.[0] || null)}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => imageInputRef.current?.click()}
                      className="p-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-indigo-400 transition-colors border border-slate-700/50 shrink-0"
                      title="Attach image"
                    >
                      <ImageIcon className="w-5 h-5" />
                    </button>
                    
                    <div className="flex-1 relative group">
                      <textarea
                        placeholder="Type a message..."
                        value={messageInput}
                        onChange={(e) => setMessageInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && !e.shiftKey) {
                            e.preventDefault();
                            handleSendMessage();
                          }
                        }}
                        rows={1}
                        className="w-full bg-slate-900/50 border border-slate-700/50 rounded-2xl pl-4 pr-14 py-4 text-sm text-white focus:outline-none focus:border-indigo-500/50 focus:bg-slate-800/80 focus:ring-1 focus:ring-indigo-500 placeholder:text-slate-500 transition-all resize-none min-h-[56px] max-h-[120px] custom-scrollbar leading-relaxed shadow-inner"
                      />
                      <button
                        onClick={handleSendMessage}
                        disabled={!messageInput.trim() && !selectedImage}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-indigo-500/30 group-focus-within:scale-105"
                      >
                        <Send className="w-4 h-4 ml-0.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-slate-500 opacity-50 p-6 text-center">
                <MessageSquare className="w-20 h-20 mb-6 text-slate-700" />
                <h3 className="text-xl font-semibold text-slate-300 mb-2">Your Messages</h3>
                <p className="max-w-xs">Select a crew member from the list to start a conversation or view history.</p>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
