'use client';
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import Sidebar from "@/components/Sidebar";
import { motion } from "framer-motion";
import { MessageSquare, MoreVertical, Trash2, Edit2, Send, AlertCircle, Users } from "lucide-react";

export default function StudentForumPage() {
  const router = useRouter();
  const [classes, setClasses] = useState([]);
  const [selectedClassId, setSelectedClassId] = useState("");
  const [posts, setPosts] = useState([]);
  const [currentUser, setCurrentUser] = useState({ id: "", role: "" });
  const [loadingClasses, setLoadingClasses] = useState(true);
  const [loadingPosts, setLoadingPosts] = useState(false);
  const [forumDisabled, setForumDisabled] = useState(false);
  const [error, setError] = useState("");
  const [newPost, setNewPost] = useState({ title: "", description: "" });
  const [commentInputs, setCommentInputs] = useState({});
  const [openMenuPostId, setOpenMenuPostId] = useState("");
  const [editingPostId, setEditingPostId] = useState("");
  const [editPost, setEditPost] = useState({ title: "", description: "" });

  useEffect(() => {
    try {
      const token = localStorage.getItem("token");
      if (!token) return;
      const payload = JSON.parse(atob(token.split('.')[1]));
      setCurrentUser({ id: payload.id || "", role: payload.role || "" });
    } catch {
      setCurrentUser({ id: "", role: "" });
    }
  }, []);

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
              Authorization: `Bearer ${token}`
            }
          }
        );

        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.message || "Failed to fetch classes");
        }

        setClasses(data.classes || []);
        if ((data.classes || []).length > 0) {
          setSelectedClassId(data.classes[0]._id);
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoadingClasses(false);
      }
    };

    fetchClasses();
  }, [router]);

  useEffect(() => {
    const fetchPosts = async () => {
      if (!selectedClassId) return;
      setLoadingPosts(true);
      setForumDisabled(false);
      setError("");

      try {
        const token = localStorage.getItem("token");
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_BACKEND_API_URL}/api/forum/class/${selectedClassId}/posts`,
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        const data = await response.json();
        if (!response.ok) {
          if (response.status === 403) {
            setForumDisabled(true);
            setPosts([]);
            return;
          }
          throw new Error(data.message || "Failed to fetch posts");
        }

        setPosts(data.posts || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoadingPosts(false);
      }
    };

    fetchPosts();
  }, [selectedClassId]);

  const handleCreatePost = async (e) => {
    e.preventDefault();
    if (!selectedClassId) return;

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_BACKEND_API_URL}/api/forum/class/${selectedClassId}/posts`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify(newPost)
        }
      );

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Failed to create post");
      }

      setNewPost({ title: "", description: "" });
      setPosts((prev) => [data.post, ...prev]);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAddComment = async (postId) => {
    const comment = (commentInputs[postId] || "").trim();
    if (!comment) return;

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_BACKEND_API_URL}/api/forum/posts/${postId}/comments`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ comment })
        }
      );

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Failed to add comment");
      }

      setPosts((prev) =>
        prev.map((post) => (post._id === postId ? data.post : post))
      );
      setCommentInputs((prev) => ({ ...prev, [postId]: "" }));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleStartEdit = (post) => {
    setEditingPostId(post._id);
    setEditPost({ title: post.title, description: post.description });
    setOpenMenuPostId("");
  };

  const handleUpdatePost = async (postId) => {
    const title = (editPost.title || "").trim();
    const description = (editPost.description || "").trim();
    if (!title || !description) {
      setError("Title and description are required");
      return;
    }

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_BACKEND_API_URL}/api/forum/posts/${postId}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ title, description })
        }
      );

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Failed to update post");
      }

      setPosts((prev) => prev.map((post) => (post._id === postId ? data.post : post)));
      setEditingPostId("");
      setEditPost({ title: "", description: "" });
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeletePost = async (post) => {
    const isModerator = currentUser.role === "tutor" || currentUser.role === "crew";
    let deletionReason = "";

    if (isModerator) {
      const reasonInput = globalThis.prompt("Reason for deleting this post (optional):", "");
      if (reasonInput === null) {
        return;
      }
      deletionReason = reasonInput.trim();
    }

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_BACKEND_API_URL}/api/forum/posts/${post._id}`,
        {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ deletion_reason: deletionReason })
        }
      );

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Failed to delete post");
      }

      if (data.post) {
        setPosts((prev) => prev.map((item) => (item._id === post._id ? data.post : item)));
      } else {
        setPosts((prev) => prev.filter((item) => item._id !== post._id));
      }

      if (editingPostId === post._id) {
        setEditingPostId("");
      }
      setOpenMenuPostId("");
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200">
      <Navbar />
      <Sidebar />
      <main className="pt-20 pl-0 md:pl-64 pr-4 md:pr-8 pb-8">
        <div className="max-w-4xl mx-auto space-y-6 mt-6">
          <div className="flex items-center gap-3 mb-8">
            <div className="p-3 bg-indigo-500/10 rounded-xl border border-indigo-500/20">
              <MessageSquare className="w-6 h-6 text-indigo-400" />
            </div>
            <h1 className="text-2xl md:text-3xl font-bold text-white tracking-tight">Class Forum</h1>
          </div>

          {loadingClasses ? (
            <div className="bg-slate-900/40 p-6 rounded-2xl border border-slate-800/60 flex justify-center">
              <div className="w-8 h-8 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin"></div>
            </div>
          ) : classes.length === 0 ? (
            <div className="bg-slate-900/40 p-12 rounded-2xl border border-slate-800/60 text-center">
              <Users className="w-12 h-12 text-slate-700 mx-auto mb-4" />
              <p className="text-slate-400">No classes available to show forum.</p>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="bg-slate-900/40 p-6 rounded-2xl border border-slate-800/60 backdrop-blur-sm">
                <label htmlFor="student-forum-class-select" className="block text-sm font-medium text-slate-400 mb-2">Select Class</label>
                <select
                  id="student-forum-class-select"
                  value={selectedClassId}
                  onChange={(e) => setSelectedClassId(e.target.value)}
                  className="bg-slate-800/50 border border-slate-700/50 rounded-xl px-4 py-3 w-full max-w-md text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                >
                  {classes.map((cls) => (
                    <option key={cls._id} value={cls._id}>
                      {cls.name}
                    </option>
                  ))}
                </select>
              </div>

              {error && (
                <div className="bg-rose-500/10 border border-rose-500/20 text-rose-400 px-4 py-3 rounded-xl flex items-center gap-3">
                  <AlertCircle className="w-5 h-5 shrink-0" />
                  {error}
                </div>
              )}

              {forumDisabled ? (
                <div className="bg-amber-500/10 border border-amber-500/20 text-amber-400 px-4 py-3 rounded-xl">
                  Forum is disabled for this class.
                </div>
              ) : (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-slate-900/40 p-6 rounded-2xl border border-slate-800/60 backdrop-blur-sm"
                >
                  <h2 className="text-lg font-semibold mb-4 text-white">Create a Discussion</h2>
                  <form onSubmit={handleCreatePost} className="space-y-4">
                    <input
                      type="text"
                      placeholder="Discussion Title"
                      value={newPost.title}
                      onChange={(e) => setNewPost((prev) => ({ ...prev, title: e.target.value }))}
                      className="w-full bg-slate-800/50 border border-slate-700/50 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all placeholder:text-slate-600"
                      required
                    />
                    <textarea
                      placeholder="What's on your mind?"
                      value={newPost.description}
                      onChange={(e) => setNewPost((prev) => ({ ...prev, description: e.target.value }))}
                      className="w-full bg-slate-800/50 border border-slate-700/50 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all placeholder:text-slate-600 min-h-[120px] resize-y"
                      required
                    />
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl transition-all shadow-lg shadow-indigo-500/20 font-medium flex items-center gap-2"
                      >
                        <Send className="w-4 h-4" />
                        Post Discussion
                      </button>
                    </div>
                  </form>
                </motion.div>
              )}

              <div className="space-y-6">
                {loadingPosts ? (
                  <div className="flex justify-center p-8">
                    <div className="w-8 h-8 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin"></div>
                  </div>
                ) : posts.length === 0 ? (
                  <div className="bg-slate-900/40 p-12 rounded-2xl border border-slate-800/60 text-center">
                    <MessageSquare className="w-12 h-12 text-slate-700 mx-auto mb-4" />
                    <p className="text-slate-500">No discussions yet. Be the first to start one!</p>
                  </div>
                ) : (
                  posts.map((post, idx) => (
                    <motion.div 
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.05 }}
                      key={post._id} 
                      className="bg-slate-900/40 rounded-2xl border border-slate-800/60 overflow-hidden"
                    >
                      <div className="p-6">
                        <div className="flex items-start justify-between gap-4 mb-4">
                          <div>
                            <h3 className="text-xl font-semibold text-white">{post.title}</h3>
                            <div className="flex items-center gap-2 mt-1">
                              <div className="w-6 h-6 rounded-full bg-indigo-500/20 flex items-center justify-center text-xs font-bold text-indigo-300">
                                {post.author_name ? post.author_name.charAt(0).toUpperCase() : '?'}
                              </div>
                              <p className="text-sm text-slate-400">
                                {post.author_name} • <span className="text-slate-500">{new Date(post.createdAt || Date.now()).toLocaleDateString()}</span>
                              </p>
                            </div>
                          </div>

                          {!post.is_deleted && (post.author_id === currentUser.id || currentUser.role === "tutor" || currentUser.role === "crew") && (
                            <div className="relative">
                              <button
                                type="button"
                                onClick={() => setOpenMenuPostId((prev) => (prev === post._id ? "" : post._id))}
                                className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
                              >
                                <MoreVertical className="w-5 h-5" />
                              </button>
                              {openMenuPostId === post._id && (
                                <div className="absolute right-0 mt-2 w-40 bg-slate-800 border border-slate-700 rounded-xl shadow-xl z-10 overflow-hidden">
                                  {post.author_id === currentUser.id && (
                                    <button
                                      type="button"
                                      onClick={() => handleStartEdit(post)}
                                      className="w-full text-left px-4 py-2.5 text-sm text-slate-300 hover:bg-slate-700 hover:text-white flex items-center gap-2 transition-colors"
                                    >
                                      <Edit2 className="w-4 h-4" /> Edit
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => handleDeletePost(post)}
                                    className="w-full text-left px-4 py-2.5 text-sm text-rose-400 hover:bg-rose-500/10 flex items-center gap-2 transition-colors"
                                  >
                                    <Trash2 className="w-4 h-4" /> Delete
                                  </button>
                                </div>
                              )}
                            </div>
                          )}
                        </div>

                        {post.is_deleted ? (
                          <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 p-4 text-sm text-amber-200">
                            <p className="flex items-center gap-2 font-medium mb-1">
                              <AlertCircle className="w-4 h-4" />
                              Post removed by {post.deleted_by_name || "a moderator"}
                              {post.deleted_by_role ? ` (${post.deleted_by_role})` : ""}
                            </p>
                            {post.deletion_reason && (
                              <p className="text-amber-200/70 ml-6">Reason: {post.deletion_reason}</p>
                            )}
                          </div>
                        ) : editingPostId === post._id ? (
                          <div className="space-y-3 bg-slate-800/30 p-4 rounded-xl border border-slate-700/50 mt-4">
                            <input
                              type="text"
                              value={editPost.title}
                              onChange={(e) => setEditPost((prev) => ({ ...prev, title: e.target.value }))}
                              className="w-full bg-slate-900/50 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                            />
                            <textarea
                              value={editPost.description}
                              onChange={(e) => setEditPost((prev) => ({ ...prev, description: e.target.value }))}
                              className="w-full bg-slate-900/50 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-1 focus:ring-indigo-500 min-h-[100px]"
                            />
                            <div className="flex gap-2 justify-end">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingPostId("");
                                  setEditPost({ title: "", description: "" });
                                }}
                                className="px-4 py-2 bg-slate-700 text-slate-300 rounded-lg hover:bg-slate-600 transition-colors text-sm"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                onClick={() => handleUpdatePost(post._id)}
                                className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-500 transition-colors text-sm"
                              >
                                Save Changes
                              </button>
                            </div>
                          </div>
                        ) : (
                          <p className="text-slate-300 whitespace-pre-line leading-relaxed">{post.description}</p>
                        )}
                      </div>

                      <div className="bg-slate-900/80 p-6 border-t border-slate-800/60">
                        <h4 className="text-sm font-semibold text-slate-400 mb-4 uppercase tracking-wider">Comments</h4>
                        {post.is_deleted ? (
                          <p className="text-sm text-slate-500">Comments are disabled for deleted posts.</p>
                        ) : post.comments && post.comments.length > 0 ? (
                          <div className="space-y-3 mb-5">
                            {post.comments.map((comment, i) => (
                              <div key={comment._id || i} className="bg-slate-800/40 rounded-xl p-4 border border-slate-700/30">
                                <p className="text-sm text-slate-200 mb-2">{comment.content}</p>
                                <div className="flex items-center gap-2">
                                  <div className="w-5 h-5 rounded-full bg-slate-700 flex items-center justify-center text-[10px] text-slate-300">
                                    {comment.user_name ? comment.user_name.charAt(0).toUpperCase() : '?'}
                                  </div>
                                  <p className="text-xs text-slate-500">{comment.user_name}</p>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-sm text-slate-500 mb-5">No comments yet.</p>
                        )}

                        {!forumDisabled && !post.is_deleted && (
                          <div className="flex gap-3 mt-4">
                            <input
                              type="text"
                              placeholder="Add a comment..."
                              value={commentInputs[post._id] || ""}
                              onChange={(e) =>
                                setCommentInputs((prev) => ({
                                  ...prev,
                                  [post._id]: e.target.value
                                }))
                              }
                              className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 placeholder:text-slate-500 transition-all"
                            />
                            <button
                              onClick={() => handleAddComment(post._id)}
                              disabled={!(commentInputs[post._id] || "").trim()}
                              className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                            >
                              <Send className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
