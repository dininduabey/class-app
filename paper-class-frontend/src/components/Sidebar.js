"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { 
  LayoutDashboard, 
  Library, 
  Users, 
  MessageSquare, 
  Settings, 
  MessageCircle,
  BookOpen
} from "lucide-react";

export default function Sidebar() {
  const router = useRouter();
  const pathname = usePathname();
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      router.push("/login");
      return;
    }

    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      setRole(payload.role);
    } catch (err) {
      console.error("Failed to decode token", err);
      localStorage.removeItem("token");
      router.push("/login");
    } finally {
      setLoading(false);
    }
  }, [router]);

  if (loading) {
    return null;
  }

  // Navigation items based on role with Lucide icons
  const navItems = {
    crew: [
      { label: "Dashboard", href: "/crew/dashboard", icon: LayoutDashboard },
      { label: "Classes", href: "/crew/classes", icon: Library },
      { label: "Bulk Sign In", href: "/crew/bulksignin", icon: Users },
      { label: "Chat", href: "/crew/chat", icon: MessageCircle },
      { label: "Forum", href: "/crew/forum", icon: MessageSquare },
      { label: "Settings", href: "/crew/settings", icon: Settings },
    ],
    tutor: [
      { label: "Dashboard", href: "/tutor/dashboard", icon: LayoutDashboard },
      { label: "Classes", href: "/tutor/classes", icon: Library },
      { label: "Forum", href: "/tutor/forum", icon: MessageSquare },
      { label: "Settings", href: "/tutor/settings", icon: Settings },
    ],
    student: [
      { label: "Dashboard", href: "/student/dashboard", icon: LayoutDashboard },
      { label: "My Classes", href: "/student/classes", icon: BookOpen },
      { label: "Chat", href: "/student/chat", icon: MessageCircle },
      { label: "Forum", href: "/student/forum", icon: MessageSquare },
      { label: "Settings", href: "/student/settings", icon: Settings },
    ],
  };

  const items = navItems[role] || [];

  return (
    <aside className="fixed left-0 top-16 h-[calc(100vh-4rem)] w-64 bg-slate-950 border-r border-slate-800/80 flex flex-col z-40">
      {/* Navigation Items */}
      <nav className="flex-1 overflow-y-auto py-6 px-3 custom-scrollbar">
        <ul className="space-y-1.5">
          {items.map((item) => {
            const isActive = pathname.startsWith(item.href);
            const Icon = item.icon;
            
            return (
              <li key={item.href} className="relative">
                {isActive && (
                  <motion.div 
                    layoutId="active-nav-bg"
                    className="absolute inset-0 bg-indigo-500/10 rounded-xl"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                  />
                )}
                
                <Link
                  href={item.href}
                  className={`relative flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-200 group ${
                    isActive
                      ? "text-indigo-400 font-medium"
                      : "text-slate-400 hover:text-slate-200 hover:bg-slate-900/50"
                  }`}
                >
                  <Icon className={`w-5 h-5 transition-colors ${isActive ? "text-indigo-400" : "text-slate-500 group-hover:text-slate-300"}`} />
                  <span className="tracking-wide">{item.label}</span>
                  
                  {isActive && (
                    <motion.div 
                      layoutId="active-nav-indicator"
                      className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-indigo-500 rounded-r-full"
                    />
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      
      {/* Footer Info Area */}
      <div className="p-4 border-t border-slate-800/50 mt-auto">
        <div className="bg-slate-900/50 rounded-xl p-4 border border-slate-800/50">
          <p className="text-xs text-slate-500 mb-1 uppercase tracking-wider font-semibold">Active Tenant</p>
          <p className="text-sm text-slate-300 font-medium truncate">Premium Education Ltd</p>
        </div>
      </div>
    </aside>
  );
}
