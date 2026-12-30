"use client";

import {
  Bell,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  Filter,
  LayoutGrid,
  Mail,
  Menu,
  MessageCircle,
  Plus,
  Search,
  Table2,
  Trash2,
  UserPlus,
  X,
} from "lucide-react";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@/lib/supabase/client";
import type {
  Board,
  BoardGroup,
  BoardItem,
  ItemStatus,
  Priority,
  TaskComment,
  Workspace,
} from "@/types/board";

type BoardAppProps = {
  workspace: Workspace;
  board: Board;
  initialGroups: BoardGroup[];
  initialItems: BoardItem[];
};

const statuses: ItemStatus[] = [
  "Working on it",
  "Done",
  "Stuck",
  "Not Started",
];

const priorities: Priority[] = ["Critical", "High", "Medium", "Low"];

const statusStyles: Record<ItemStatus, string> = {
  "Working on it": "bg-amber-100 text-amber-800",
  Done: "bg-emerald-100 text-emerald-800",
  Stuck: "bg-red-100 text-red-800",
  "Not Started": "bg-slate-100 text-slate-600",
};

const priorityStyles: Record<Priority, string> = {
  Critical: "bg-red-50 text-red-700 border-red-200",
  High: "bg-orange-50 text-orange-700 border-orange-200",
  Medium: "bg-blue-50 text-blue-700 border-blue-200",
  Low: "bg-slate-50 text-slate-600 border-slate-200",
};

function Avatar({ item, small = false }: { item: BoardItem; small?: boolean }) {
  return (
    <div
      className={`${small ? "h-7 w-7 text-[10px]" : "h-8 w-8 text-xs"} flex shrink-0 items-center justify-center rounded-full font-bold text-white ring-2 ring-white`}
      style={{ backgroundColor: item.ownerColor }}
      title={item.ownerName}
    >
      {item.ownerInitials}
    </div>
  );
}

function StatusSelect({
  value,
  onChange,
}: {
  value: ItemStatus;
  onChange: (value: ItemStatus) => void;
}) {
  return (
    <select
      value={value}
      onChange={(event) => onChange(event.target.value as ItemStatus)}
      className={`w-[118px] rounded-md px-2 py-1.5 text-xs font-semibold outline-none ${statusStyles[value]}`}
      aria-label="Status"
    >
      {statuses.map((status) => (
        <option key={status} value={status}>
          {status}
        </option>
      ))}
    </select>
  );
}

function MyWorkSection({
  items,
  groups,
  boards,
  comments,
  currentUser,
  search,
  setSearch,
  updateItem,
  openTask,
}: {
  items: BoardItem[];
  groups: BoardGroup[];
  boards: Board[];
  comments: TaskComment[];
  currentUser: string;
  search: string;
  setSearch: (value: string) => void;
  updateItem: (id: string, patch: Partial<BoardItem>) => void;
  openTask: (itemId: string) => void;
}) {
  const [collapsedBuckets, setCollapsedBuckets] = useState<string[]>([
    "Today",
    "This week",
    "Next week",
    "Later",
    "Without a date",
  ]);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const weekEnd = new Date(today);
  weekEnd.setDate(today.getDate() + (7 - today.getDay()));
  const nextWeekEnd = new Date(weekEnd);
  nextWeekEnd.setDate(weekEnd.getDate() + 7);

  const assigned = items.filter((item) => {
    const matchesUser = item.ownerName === currentUser;
    const matchesSearch =
      !search.trim() ||
      item.name.toLowerCase().includes(search.trim().toLowerCase());
    return matchesUser && matchesSearch;
  });

  const bucket = (item: BoardItem) => {
    if (!item.dueDate) return "Without a date";
    const date = new Date(`${item.dueDate}T00:00:00`);
    if (date < today) return "Past dates";
    if (date.getTime() === today.getTime()) return "Today";
    if (date <= weekEnd) return "This week";
    if (date <= nextWeekEnd) return "Next week";
    return "Later";
  };

  const buckets = [
    "Past dates",
    "Today",
    "This week",
    "Next week",
    "Later",
    "Without a date",
  ];

  return (
    <div className="min-h-0 flex-1 overflow-auto bg-white px-3 py-3 md:px-6 md:py-4">
      <label className="mb-4 flex h-9 w-[260px] items-center gap-2 rounded-md border border-slate-200 px-3">
        <Search size={14} className="text-slate-400" />
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search"
          className="w-full text-xs outline-none"
        />
      </label>
      <div className="grid h-9 grid-cols-[34%_14%_16%_14%_12%_10%] border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-400">
        <div className="flex items-center px-3">Task</div>
        <div className="flex items-center px-3">Group</div>
        <div className="flex items-center px-3">Board</div>
        <div className="flex items-center px-3">People</div>
        <div className="flex items-center px-3">Date</div>
        <div className="flex items-center px-3">Status</div>
      </div>
      {buckets.map((name) => {
        const bucketItems = assigned.filter((item) => bucket(item) === name);
        const open = !collapsedBuckets.includes(name);
        return (
          <section key={name} className="mb-1 border-b border-slate-100">
            <button
              onClick={() =>
                setCollapsedBuckets((current) =>
                  current.includes(name)
                    ? current.filter((entry) => entry !== name)
                    : [...current, name],
                )
              }
              className="flex h-12 w-full items-center gap-2 text-left"
            >
              {open ? <ChevronDown size={15} className="text-slate-400" /> : <ChevronRight size={15} className="text-slate-400" />}
              <span className={`text-sm font-semibold ${name === "Today" ? "text-sky-600" : name === "This week" ? "text-sky-500" : name === "Next week" ? "text-blue-500" : "text-slate-600"}`}>
                {name}
              </span>
              <span className="text-xs text-slate-400">{bucketItems.length} items</span>
            </button>
            {open && bucketItems.map((item) => {
              const group = groups.find((entry) => entry.id === item.groupId);
              const taskBoard = boards.find((entry) => entry.id === item.boardId);
              const taskComments = comments
                .filter((comment) => comment.itemId === item.id)
                .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
              const latestComment = taskComments[0];
              return (
                <div key={item.id} className="grid min-h-14 grid-cols-[34%_14%_16%_14%_12%_10%] border-t border-slate-100 text-xs">
                  <div className="flex items-center border-l-[3px] px-3" style={{ borderLeftColor: group?.color || "#94a3b8" }}>
                    <input
                      value={item.name}
                      onChange={(event) => updateItem(item.id, { name: event.target.value })}
                      className="min-w-0 flex-1 outline-none"
                    />
                    <button
                      onClick={() => openTask(item.id)}
                      className="ml-2 flex shrink-0 items-center gap-1 rounded-md px-1.5 py-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                      title="Open comments"
                    >
                      <MessageCircle size={13} />
                      {taskComments.length > 0 && (
                        <span className="text-[10px] font-bold">{taskComments.length}</span>
                      )}
                    </button>
                    {latestComment && (
                      <span className="ml-1 max-w-[180px] truncate text-[10px] text-slate-400" title={latestComment.body}>
                        {latestComment.body}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center px-3 text-slate-500">{group?.name || "No group"}</div>
                  <div className="flex items-center px-3">
                    <span className="max-w-full truncate rounded-md bg-blue-50 px-2 py-1 font-semibold text-blue-700" title={taskBoard?.name}>
                      {taskBoard?.name || "No board"}
                    </span>
                  </div>
                  <div className="flex items-center px-3">
                    <Avatar item={item} small />
                  </div>
                  <div className="flex items-center px-3">
                    <input
                      type="date"
                      value={item.dueDate || ""}
                      onChange={(event) => updateItem(item.id, { dueDate: event.target.value || null })}
                      className="w-full outline-none"
                    />
                  </div>
                  <div className="flex items-center px-3">
                    <span className={`max-w-full truncate rounded px-2 py-1 text-[10px] font-semibold ${statusStyles[item.status]}`}>
                      {item.status}
                    </span>
                  </div>
                </div>
              );
            })}
          </section>
        );
      })}
    </div>
  );
}

export default function BoardApp({
  workspace,
  board,
  initialGroups,
  initialItems,
}: BoardAppProps) {
  const router = useRouter();
  const [groups, setGroups] = useState(initialGroups);
  const [items, setItems] = useState(initialItems);
  const [view, setView] = useState<"table" | "kanban">("table");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [collapsedGroups, setCollapsedGroups] = useState<string[]>([]);
  const [draggedItemId, setDraggedItemId] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [activeBoard, setActiveBoard] = useState(board);
  const [boards, setBoards] = useState<Board[]>([board]);
  const [boardModalOpen, setBoardModalOpen] = useState(false);
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [members, setMembers] = useState<string[]>([]);
  const [activeSection, setActiveSection] = useState<"board" | "my-work">("board");
  const [currentUser, setCurrentUser] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [boardsCollapsed, setBoardsCollapsed] = useState(false);
  const [controlsCollapsed, setControlsCollapsed] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [comments, setComments] = useState<TaskComment[]>([]);

  useEffect(() => {
    if (!hydrated || !authEmail) return;
    const prefix = `bossfeb:${encodeURIComponent(authEmail)}`;
    window.localStorage.setItem(`${prefix}:items`, JSON.stringify(items));
  }, [items, hydrated, authEmail]);

  useEffect(() => {
    if (!hydrated || !authEmail) return;
    const prefix = `bossfeb:${encodeURIComponent(authEmail)}`;
    window.localStorage.setItem(`${prefix}:groups`, JSON.stringify(groups));
  }, [groups, hydrated, authEmail]);

  useEffect(() => {
    if (!hydrated || !authEmail) return;
    const prefix = `bossfeb:${encodeURIComponent(authEmail)}`;
    window.localStorage.setItem(`${prefix}:boards`, JSON.stringify(boards));
  }, [boards, hydrated, authEmail]);

  useEffect(() => {
    if (!hydrated || !authEmail) return;
    const prefix = `bossfeb:${encodeURIComponent(authEmail)}`;
    window.localStorage.setItem(`${prefix}:members`, JSON.stringify(members));
  }, [members, hydrated, authEmail]);

  useEffect(() => {
    if (!hydrated || !authEmail) return;
    const prefix = `bossfeb:${encodeURIComponent(authEmail)}`;
    window.localStorage.setItem(`${prefix}:current-user`, currentUser);
  }, [currentUser, hydrated, authEmail]);

  useEffect(() => {
    if (!hydrated || !authEmail) return;
    const prefix = `bossfeb:${encodeURIComponent(authEmail)}`;
    window.localStorage.setItem(`${prefix}:comments`, JSON.stringify(comments));
  }, [comments, hydrated, authEmail]);

  useEffect(() => {
    function handleEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setSelectedTaskId(null);
      setModalOpen(false);
      setBoardModalOpen(false);
      setInviteModalOpen(false);
    }
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, []);

  useEffect(() => {
    const supabase = createBrowserClient();
    if (!supabase) return;

    function loadAccount(email: string) {
      setAuthEmail(email);
      setCurrentUser(email);
      setHydrated(false);

      [
        "bossfeb-items",
        "bossfeb-groups",
        "bossfeb-boards",
        "bossfeb-members",
        "bossfeb-current-user",
        "bossfeb-comments",
      ].forEach((key) => window.localStorage.removeItem(key));

      if (!email) {
        setItems(initialItems);
        setGroups(initialGroups);
        setBoards([board]);
        setMembers([]);
        setComments([]);
        setHydrated(true);
        return;
      }

      const prefix = `bossfeb:${encodeURIComponent(email)}`;
      try {
        const savedItems = window.localStorage.getItem(`${prefix}:items`);
        const savedGroups = window.localStorage.getItem(`${prefix}:groups`);
        const savedBoards = window.localStorage.getItem(`${prefix}:boards`);
        const savedMembers = window.localStorage.getItem(`${prefix}:members`);
        const savedComments = window.localStorage.getItem(`${prefix}:comments`);

        setItems(savedItems ? JSON.parse(savedItems) : initialItems);
        setGroups(savedGroups ? JSON.parse(savedGroups) : initialGroups);
        setBoards(savedBoards ? JSON.parse(savedBoards) : [board]);
        setMembers(
          savedMembers
            ? JSON.parse(savedMembers)
            : [email],
        );
        setComments(savedComments ? JSON.parse(savedComments) : []);
      } catch {
        setItems(initialItems);
        setGroups(initialGroups);
        setBoards([board]);
        setMembers([email]);
        setComments([]);
      } finally {
        setHydrated(true);
      }
    }

    supabase.auth.getSession().then(({ data }) => {
      loadAccount(data.session?.user.email ?? "");
    });

    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      loadAccount(session?.user.email ?? "");
    });

    return () => data.subscription.unsubscribe();
  }, [board, initialGroups, initialItems]);

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase();
    const boardItems = items.filter((item) => item.boardId === activeBoard.id);
    if (!query) return boardItems;
    return boardItems.filter(
      (item) =>
        item.name.toLowerCase().includes(query) ||
        item.ownerName.toLowerCase().includes(query) ||
        item.status.toLowerCase().includes(query),
    );
  }, [items, search, activeBoard.id]);

  function updateItem(id: string, patch: Partial<BoardItem>) {
    setItems((current) =>
      current.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );
  }

  function addItem(groupId: string, name: string) {
    const nextPosition = items.filter((item) => item.groupId === groupId).length;
    const item: BoardItem = {
      id: `item-${Date.now()}`,
      boardId: activeBoard.id,
      groupId,
      name: name.trim() || "New item",
      ownerName: currentUser,
      ownerInitials: currentUser
        ? currentUser.split(" ").map((part) => part[0]).join("").slice(0, 2)
        : "",
      ownerColor: "#f59e0b",
      status: "Not Started",
      priority: "Medium",
      dueDate: null,
      position: nextPosition,
    };
    setItems((current) => [...current, item]);
  }

  function handleNewItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") || "").trim();
    if (!name) return;
    addItem(String(form.get("groupId")), name);
    setModalOpen(false);
  }

  function handleNewBoard(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get("boardName") || "").trim();
    if (!name) return;
    const nextBoard: Board = {
      id: `board-${Date.now()}`,
      workspaceId: workspace.id,
      name,
      description: "New team board",
      createdAt: new Date().toISOString(),
    };
    setBoards((current) => [...current, nextBoard]);
    setActiveBoard(nextBoard);
    setBoardModalOpen(false);
  }

  function handleInvite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") || "").trim();
    if (!email) return;
    const name = email.split("@")[0].replace(/[._-]+/g, " ");
    const displayName = name.replace(/\b\w/g, (character) => character.toUpperCase());
    setMembers((current) => [...current, displayName]);
    setInviteModalOpen(false);
  }

  function toggleGroup(groupId: string) {
    setCollapsedGroups((current) =>
      current.includes(groupId)
        ? current.filter((id) => id !== groupId)
        : [...current, groupId],
    );
  }

  function moveItem(status: ItemStatus) {
    if (!draggedItemId) return;
    updateItem(draggedItemId, { status });
    setDraggedItemId(null);
  }

  function addComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedTaskId) return;
    const form = new FormData(event.currentTarget);
    const body = String(form.get("comment") || "").trim();
    if (!body) return;
    setComments((current) => [
      ...current,
      {
        id: `comment-${Date.now()}`,
        itemId: selectedTaskId,
        userId: currentUser,
        authorName: currentUser,
        body,
        createdAt: new Date().toISOString(),
      },
    ]);
    event.currentTarget.reset();
  }

  function markDone(itemId: string) {
    updateItem(itemId, {
      status: "Done",
      doneAt: new Date().toISOString(),
    });
  }

  function deleteTask(itemId: string) {
    if (!window.confirm("Delete this task? This cannot be undone.")) return;
    setItems((current) => current.filter((item) => item.id !== itemId));
    setComments((current) => current.filter((comment) => comment.itemId !== itemId));
    setSelectedTaskId((current) => (current === itemId ? null : current));
  }

  function deleteComment(commentId: string) {
    if (!window.confirm("Delete this comment?")) return;
    setComments((current) => current.filter((comment) => comment.id !== commentId));
  }

  function deleteGroup(groupId: string) {
    if (!window.confirm("Delete this group and all of its tasks?")) return;
    setGroups((current) => current.filter((group) => group.id !== groupId));
    setItems((current) => current.filter((item) => item.groupId !== groupId));
  }

  function deleteBoard(boardId: string) {
    if (!window.confirm("Delete this board and all of its tasks?")) return;
    setBoards((current) => {
      const remaining = current.filter((entry) => entry.id !== boardId);
      if (activeBoard.id === boardId) {
        setActiveBoard(remaining[0] || board);
      }
      return remaining;
    });
    setItems((current) => current.filter((item) => item.boardId !== boardId));
  }

  function removeMember(memberName: string) {
    if (!window.confirm(`Remove ${memberName} from the workspace?`)) return;
    setMembers((current) => current.filter((member) => member !== memberName));
  }

  const selectedTask = items.find((item) => item.id === selectedTaskId) ?? null;
  const selectedComments = selectedTaskId
    ? comments.filter((comment) => comment.itemId === selectedTaskId)
    : [];

  return (
    <div className="h-screen overflow-hidden bg-[#f7f8fb] text-slate-800">
      <nav className="absolute inset-y-0 left-0 z-20 hidden w-[58px] flex-col items-center border-r border-slate-200 bg-white py-2 md:flex">
        <button className="mb-3 grid h-9 w-9 place-items-center text-lg font-black" title="BossFeb">
          <span className="text-[#ff3d71]">●</span><span className="-ml-1 text-[#ffcb00]">●</span><span className="-ml-1 text-[#00c875]">●</span>
        </button>
        <button
          onClick={() => setActiveSection("board")}
          title="Workspace"
          className={`mt-1 grid h-11 w-11 place-items-center rounded-lg ${activeSection === "board" ? "bg-blue-50 text-blue-600" : "text-slate-400 hover:bg-slate-50 hover:text-slate-600"}`}
        >
          <LayoutGrid size={18} />
        </button>
        <button
          onClick={() => setActiveSection("my-work")}
          title="My Work"
          className={`mt-1 grid h-11 w-11 place-items-center rounded-lg ${activeSection === "my-work" ? "bg-blue-50 text-blue-600" : "text-slate-400 hover:bg-slate-50 hover:text-slate-600"}`}
        >
          <ClipboardCheck size={18} />
        </button>
      </nav>

      {mobileMenuOpen && (
        <button
          aria-label="Close workspace menu"
          onClick={() => setMobileMenuOpen(false)}
          className="bossfeb-panel-backdrop fixed inset-0 z-40 bg-slate-900/25 md:hidden"
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-[280px] overflow-hidden border-r border-slate-200 bg-white shadow-xl transition-transform duration-200 md:absolute md:left-[58px] md:z-10 md:shadow-none ${mobileMenuOpen ? "translate-x-0" : "-translate-x-full"} ${sidebarCollapsed ? "md:w-0" : "md:w-[198px]"} md:translate-x-0`}
      >
        <div className="h-[52px] border-b border-slate-100 px-3 flex items-center">
          <div className="flex w-full items-center gap-2 text-sm font-semibold text-slate-700">
            Workspaces
            <button
              onClick={() => {
                setSidebarCollapsed(true);
                setMobileMenuOpen(false);
              }}
              className="ml-auto grid h-7 w-7 place-items-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              title="Close workspace sidebar"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
        <div className="px-2 py-3">
          <button className="flex h-9 w-full items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-slate-700">
            <span className="grid h-5 w-5 place-items-center rounded bg-blue-600 text-[9px] text-white">M</span>
            <span className="truncate">{workspace.name}</span>
            <ChevronDown size={12} className="ml-auto text-slate-400" />
          </button>
          <nav className="mt-3 space-y-0.5 text-xs">
            <button onClick={() => { setActiveSection("board"); setSearch(""); setMobileMenuOpen(false); }} className={`flex h-9 w-full items-center gap-2 rounded-md px-2.5 ${activeSection === "board" ? "bg-slate-50 font-semibold text-slate-800" : "text-slate-600 hover:bg-slate-50"}`}>
              <LayoutGrid size={15} /> Workspace home
            </button>
            <button onClick={() => { setActiveSection("my-work"); setMobileMenuOpen(false); }} className={`flex h-9 w-full items-center gap-2 rounded-md px-2.5 ${activeSection === "my-work" ? "bg-slate-50 font-semibold text-slate-800" : "text-slate-600 hover:bg-slate-50"}`}>
              <ClipboardCheck size={15} /> My work
            </button>
          </nav>
          <div className="mt-4">
            <div className="flex h-8 items-center px-2.5 text-[11px] font-semibold text-slate-500">
              <button onClick={() => setBoardsCollapsed((value) => !value)} className="flex items-center gap-1">
                {boardsCollapsed ? <ChevronRight size={12} /> : <ChevronDown size={12} />}
                Boards
              </button>
              <button onClick={() => setBoardModalOpen(true)} className="ml-auto rounded p-1 hover:bg-slate-100" title="Create board">
                <Plus size={13} />
              </button>
            </div>
            {!boardsCollapsed && boards.map((entry) => (
              <div
                key={entry.id}
                className={`group mt-0.5 flex h-8 w-full items-center rounded-md ${activeSection === "board" && activeBoard.id === entry.id ? "bg-blue-50 text-blue-700" : "text-slate-600 hover:bg-slate-50"}`}
              >
                <button
                  onClick={() => {
                    setActiveBoard(entry);
                    setActiveSection("board");
                    setMobileMenuOpen(false);
                  }}
                  className="flex h-full min-w-0 flex-1 items-center gap-2 px-2.5 text-xs font-semibold"
                >
                  <span className={`h-2 w-2 shrink-0 rounded-sm ${activeBoard.id === entry.id ? "bg-blue-500" : "bg-slate-300"}`} />
                  <span className="truncate">{entry.name}</span>
                </button>
                <button
                  onClick={() => deleteBoard(entry.id)}
                  className="mr-1 hidden h-6 w-6 place-items-center rounded text-slate-400 hover:bg-red-50 hover:text-red-600 group-hover:grid"
                  title={`Delete ${entry.name}`}
                >
                  <Trash2 size={12} />
                </button>
              </div>
            ))}
          </div>
        </div>
      </aside>

      {sidebarCollapsed && (
        <button
          onClick={() => setSidebarCollapsed(false)}
          className="fixed left-[58px] top-[52px] z-30 hidden h-8 w-7 place-items-center rounded-r-lg border border-l-0 border-slate-200 bg-white text-slate-400 shadow-sm hover:text-slate-700 md:grid"
          title="Open workspace sidebar"
        >
          <ChevronRight size={15} />
        </button>
      )}

      <main className={`absolute inset-y-0 left-0 right-0 flex flex-col md:left-[256px] ${sidebarCollapsed ? "md:left-[58px]" : ""}`}>
        <header className="h-[52px] shrink-0 border-b border-slate-200 bg-white px-3 md:px-5">
          <div className="flex h-full items-center">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="mr-2 grid h-9 w-9 shrink-0 place-items-center rounded-lg text-slate-600 hover:bg-slate-100 md:hidden"
              title="Open menu"
              aria-label="Open menu"
            >
              <Menu size={20} />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-[15px] font-bold tracking-tight text-slate-900">
                  {activeSection === "my-work" ? "My Work" : activeBoard.name}
                </h1>
                <ChevronDown size={16} className="text-slate-400" />
              </div>
            </div>
            <div className="ml-auto flex items-center gap-2">
              <label className="mr-2 hidden h-8 w-[220px] items-center gap-2 rounded-md border border-slate-200 px-2.5 md:flex">
                <Search size={13} className="text-slate-400" />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search for anything..."
                  className="min-w-0 flex-1 text-xs outline-none"
                />
              </label>
              <button className="hidden rounded-md p-2 text-slate-400 hover:bg-slate-100 md:block" aria-label="Notifications">
                <Bell size={18} />
              </button>
              {authEmail ? (
                <div className="relative">
                  <button
                    onClick={() => setAccountMenuOpen((open) => !open)}
                    className="flex h-9 items-center gap-2 rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <span className="grid h-6 w-6 place-items-center rounded-full bg-blue-600 text-[9px] font-bold text-white">
                      {authEmail.slice(0, 2).toUpperCase()}
                    </span>
                    <span className="hidden max-w-[180px] truncate lg:block">{authEmail}</span>
                    <ChevronDown size={13} className="text-slate-400" />
                  </button>
                  {accountMenuOpen && (
                    <div className="bossfeb-modal-enter absolute right-0 top-11 z-40 w-[220px] rounded-xl border border-slate-200 bg-white p-2 shadow-xl">
                      <div className="px-2 py-2">
                        <div className="truncate text-xs font-bold text-slate-800">{authEmail}</div>
                        <div className="mt-0.5 text-[10px] text-slate-400">Signed in</div>
                      </div>
                      <button
                        onClick={async () => {
                          const supabase = createBrowserClient();
                          await supabase?.auth.signOut();
                          setAuthEmail("");
                          setCurrentUser("");
                          setAccountMenuOpen(false);
                        }}
                        className="flex h-9 w-full items-center rounded-md px-2 text-xs font-semibold text-red-600 hover:bg-red-50"
                      >
                        Sign out
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <button
                  onClick={() => router.push("/login")}
                  className="flex h-9 items-center rounded-lg border border-slate-200 px-3 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  Sign in
                </button>
              )}
              <button
                onClick={() => setInviteModalOpen(true)}
                className="hidden h-8 items-center gap-1.5 rounded-md border border-slate-200 px-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 md:flex"
              >
                <UserPlus size={14} />
                Invite
              </button>
              <button
                onClick={() => setModalOpen(true)}
                className="flex h-9 items-center gap-1.5 rounded-lg bg-violet-600 px-2.5 text-xs font-bold text-white shadow-sm shadow-violet-200 hover:bg-violet-700 md:px-3.5"
              >
                <Plus size={16} />
                <span className="hidden md:inline">New Item</span>
              </button>
            </div>
          </div>
        </header>

        {activeSection === "board" ? (
        <div className="flex h-[52px] shrink-0 items-center overflow-x-auto border-b border-slate-200 bg-white px-3 md:px-6">
          <div className="flex h-full items-center gap-1">
            <button
              onClick={() => setView("table")}
              className={`flex h-full items-center gap-2 border-b-2 px-3 text-xs font-semibold ${view === "table" ? "border-violet-600 text-violet-700" : "border-transparent text-slate-500"}`}
            >
              <Table2 size={15} />
              Main Table
            </button>
            <button
              onClick={() => setView("kanban")}
              className={`flex h-full items-center gap-2 border-b-2 px-3 text-xs font-semibold ${view === "kanban" ? "border-violet-600 text-violet-700" : "border-transparent text-slate-500"}`}
            >
              <LayoutGrid size={15} />
              Kanban
            </button>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <button
              onClick={() => setControlsCollapsed((value) => !value)}
              className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100"
              title="Collapse toolbar"
            >
              {controlsCollapsed ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
            </button>
            {!controlsCollapsed && (
            <>
            <label className="hidden h-8 w-44 items-center gap-2 rounded-md border border-slate-200 px-2.5 md:flex">
              <Search size={14} className="text-slate-400" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Quick search"
                className="min-w-0 flex-1 text-xs outline-none"
              />
            </label>
            <button className="flex h-8 items-center gap-1.5 rounded-md border border-slate-200 px-2.5 text-xs font-semibold text-slate-500 hover:bg-slate-50">
              <Filter size={14} />
              Filter
            </button>
            </>
            )}
          </div>
        </div>
        ) : (
          <div className="flex h-[52px] shrink-0 items-center border-b border-slate-200 bg-white px-6">
            <div className="flex h-full items-center gap-1">
              <button className="flex h-full items-center border-b-2 border-violet-600 px-3 text-xs font-semibold text-violet-700">
                <Table2 size={15} className="mr-2" /> Table
              </button>
              <button className="flex h-full items-center border-b-2 border-transparent px-3 text-xs font-semibold text-slate-500">
                <CalendarDays size={15} className="mr-2" /> Calendar
              </button>
            </div>
            <button className="ml-auto rounded-md border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600">
              Customize
            </button>
          </div>
        )}

        {activeSection === "my-work" ? (
          <MyWorkSection
            items={items}
            groups={groups}
            boards={boards}
            comments={comments}
            currentUser={currentUser}
            search={search}
            setSearch={setSearch}
            updateItem={updateItem}
            openTask={setSelectedTaskId}
          />
        ) : view === "table" ? (
          <div className="min-h-0 flex-1 overflow-auto bg-white p-4">
            {groups.map((group) => {
              const groupItems = filteredItems.filter((item) => item.groupId === group.id);
              const collapsed = collapsedGroups.includes(group.id);
              return (
                <section key={group.id} className="mb-4 overflow-hidden border-b border-slate-100 bg-white">
                  <div className="group flex h-11 w-full items-center border-b border-slate-100 px-3">
                    <button
                      onClick={() => toggleGroup(group.id)}
                      className="flex h-full min-w-0 flex-1 items-center gap-2 text-left"
                    >
                      {collapsed ? <ChevronRight size={16} /> : <ChevronDown size={16} />}
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: group.color }} />
                      <span className="text-sm font-bold" style={{ color: group.color }}>{group.name}</span>
                      <span className="text-xs text-slate-400">{groupItems.length} items</span>
                    </button>
                    <button
                      onClick={() => deleteGroup(group.id)}
                      className="hidden h-7 w-7 place-items-center rounded text-slate-400 hover:bg-red-50 hover:text-red-600 group-hover:grid"
                      title={`Delete ${group.name}`}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                  {!collapsed && (
                    <table className="w-full table-fixed border-collapse text-left">
                      <thead>
                        <tr className="h-9 border-b border-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          <th className="w-[38%] px-3">Item</th>
                          <th className="w-[15%] px-2">Owner</th>
                          <th className="w-[17%] px-2">Status</th>
                          <th className="w-[15%] px-2">Priority</th>
                          <th className="w-[15%] px-2">Due date</th>
                        </tr>
                      </thead>
                      <tbody>
                        {groupItems.map((item) => (
                          <tr key={item.id} className="h-12 border-b border-slate-100 hover:bg-slate-50/70">
                            <td className="border-l-[3px] px-3" style={{ borderLeftColor: group.color }}>
                              <input
                                value={item.name}
                                onChange={(event) => updateItem(item.id, { name: event.target.value })}
                                onDoubleClick={() => setSelectedTaskId(item.id)}
                                className="w-full bg-transparent text-xs font-semibold text-slate-700 outline-none"
                                aria-label="Item name"
                              />
                            </td>
                            <td className="px-2">
                              <select
                                value={item.ownerName}
                                onChange={(event) => {
                                  const ownerName = event.target.value;
                                  const ownerInitials = ownerName.split(" ").map((part) => part[0]).join("").slice(0, 2);
                                  updateItem(item.id, { ownerName, ownerInitials });
                                }}
                                className="w-full rounded-md border border-slate-200 bg-white px-2 py-1.5 text-xs outline-none"
                                aria-label="Assign owner"
                              >
                                <option value="">Unassigned</option>
                                {Array.from(new Set([...(currentUser ? [currentUser] : []), ...members])).map((member) => (
                                  <option key={member} value={member}>{member}</option>
                                ))}
                              </select>
                            </td>
                            <td className="px-2">
                              <StatusSelect
                                value={item.status}
                                onChange={(status) => updateItem(item.id, { status })}
                              />
                            </td>
                            <td className="px-2">
                              <select
                                value={item.priority}
                                onChange={(event) => updateItem(item.id, { priority: event.target.value as Priority })}
                                className={`rounded border px-2 py-1 text-xs font-semibold outline-none ${priorityStyles[item.priority]}`}
                              >
                                {priorities.map((priority) => (
                                  <option key={priority} value={priority}>{priority}</option>
                                ))}
                              </select>
                            </td>
                            <td className="px-2">
                              <input
                                type="date"
                                value={item.dueDate || ""}
                                onChange={(event) => updateItem(item.id, { dueDate: event.target.value || null })}
                                className="w-[125px] rounded border border-transparent px-1 py-1 text-xs text-slate-500 outline-none hover:border-slate-200"
                                aria-label="Due date"
                              />
                              <button
                                onClick={() => setSelectedTaskId(item.id)}
                                className="ml-1 inline-grid h-7 w-7 place-items-center rounded text-slate-400 hover:bg-slate-100"
                                title="Open task and comments"
                              >
                                <MessageCircle size={14} />
                              </button>
                              <button
                                onClick={() => deleteTask(item.id)}
                                className="ml-1 inline-grid h-7 w-7 place-items-center rounded text-slate-400 hover:bg-red-50 hover:text-red-600"
                                title="Delete task"
                              >
                                <Trash2 size={13} />
                              </button>
                            </td>
                          </tr>
                        ))}
                        <tr>
                          <td colSpan={5} className="h-11 px-3">
                            <form
                              onSubmit={(event) => {
                                event.preventDefault();
                                const form = new FormData(event.currentTarget);
                                addItem(group.id, String(form.get("name") || ""));
                                event.currentTarget.reset();
                              }}
                              className="flex items-center"
                            >
                              <Plus size={14} className="mr-2 text-slate-400" />
                              <input
                                name="name"
                                placeholder="Add item..."
                                className="w-full text-xs text-slate-500 outline-none"
                              />
                            </form>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  )}
                </section>
              );
            })}
          </div>
        ) : (
          <div className="min-h-0 flex-1 overflow-auto p-5">
            <div className="flex h-full min-w-max gap-4">
              {statuses.map((status) => {
                const statusItems = filteredItems.filter((item) => item.status === status);
                return (
                  <div
                    key={status}
                    onDragOver={(event) => event.preventDefault()}
                    onDrop={() => moveItem(status)}
                    className="w-[278px] shrink-0 rounded-xl border border-slate-200 bg-slate-100/70 p-2"
                  >
                    <div className="mb-2 flex h-9 items-center gap-2 px-2">
                      <span className={`h-2.5 w-2.5 rounded-full ${status === "Done" ? "bg-emerald-500" : status === "Stuck" ? "bg-red-500" : status === "Working on it" ? "bg-amber-500" : "bg-slate-400"}`} />
                      <span className="text-xs font-bold text-slate-700">{status}</span>
                      <span className="ml-auto rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-slate-400">{statusItems.length}</span>
                    </div>
                    <div className="space-y-2">
                      {statusItems.map((item) => {
                        const group = groups.find((entry) => entry.id === item.groupId);
                        return (
                          <article
                            key={item.id}
                            draggable
                            onDragStart={() => setDraggedItemId(item.id)}
                            onDragEnd={() => setDraggedItemId(null)}
                            className="cursor-grab rounded-lg border border-slate-200 bg-white p-3 shadow-[0_1px_3px_rgba(15,23,42,0.06)] active:cursor-grabbing"
                          >
                            <div className="mb-2 flex items-center">
                              <span
                                className="rounded px-1.5 py-0.5 text-[9px] font-bold"
                                style={{ backgroundColor: `${group?.color}18`, color: group?.color }}
                              >
                                {group?.name}
                              </span>
                              <select
                                value={item.status}
                                onChange={(event) => updateItem(item.id, { status: event.target.value as ItemStatus })}
                                className="ml-auto rounded border-0 bg-slate-50 px-1 py-0.5 text-[9px] text-slate-400 outline-none"
                                aria-label={`Move ${item.name}`}
                              >
                                {statuses.map((entry) => <option key={entry}>{entry}</option>)}
                              </select>
                            </div>
                            <h3 className="text-xs font-bold leading-5 text-slate-800">{item.name}</h3>
                            <div className="mt-3 flex items-center">
                              <span className={`rounded border px-1.5 py-0.5 text-[9px] font-bold ${priorityStyles[item.priority]}`}>
                                {item.priority}
                              </span>
                              <div className="ml-auto flex items-center gap-2">
                                {item.dueDate && (
                                  <span className="text-[10px] text-slate-400">
                                    {new Date(`${item.dueDate}T00:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                                  </span>
                                )}
                                <Avatar item={item} small />
                              </div>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </main>

      {modalOpen && (
        <div
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setModalOpen(false);
          }}
          className="bossfeb-panel-backdrop fixed inset-0 z-50 flex items-center justify-center bg-slate-900/25"
          role="dialog"
          aria-modal="true"
        >
          <form onSubmit={handleNewItem} onMouseDown={(event) => event.stopPropagation()} className="bossfeb-modal-enter w-[440px] rounded-xl border border-slate-200 bg-white p-5 shadow-2xl">
            <div className="mb-5 flex items-center">
              <h2 className="text-lg font-bold text-slate-900">Create new item</h2>
              <button type="button" onClick={() => setModalOpen(false)} className="ml-auto rounded-md p-1.5 text-slate-400 hover:bg-slate-100" aria-label="Close">
                <X size={18} />
              </button>
            </div>
            <label className="block text-xs font-bold text-slate-600">
              Item name
              <input name="name" autoFocus required placeholder="Enter item name" className="mt-2 h-11 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal outline-none focus:border-violet-400" />
            </label>
            <label className="mt-4 block text-xs font-bold text-slate-600">
              Group
              <select name="groupId" defaultValue={groups[0]?.id} className="mt-2 h-11 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal outline-none">
                {groups.map((group) => <option key={group.id} value={group.id}>{group.name}</option>)}
              </select>
            </label>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={() => setModalOpen(false)} className="h-9 rounded-lg border border-slate-200 px-4 text-xs font-bold text-slate-600">Cancel</button>
              <button type="submit" className="h-9 rounded-lg bg-violet-600 px-4 text-xs font-bold text-white hover:bg-violet-700">Create item</button>
            </div>
          </form>
        </div>
      )}

      {selectedTask && (
        <div
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelectedTaskId(null);
          }}
          className="bossfeb-panel-backdrop fixed inset-0 z-50 flex justify-end bg-slate-900/20"
          role="dialog"
          aria-modal="true"
        >
          <aside onMouseDown={(event) => event.stopPropagation()} className="bossfeb-panel-enter flex h-full w-full flex-col border-l border-slate-200 bg-white shadow-2xl md:w-[430px]">
            <div className="flex h-16 items-center border-b border-slate-200 px-5">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {activeBoard.name}
                </div>
                <h2 className="mt-1 max-w-[330px] truncate text-sm font-bold text-slate-900">
                  {selectedTask.name}
                </h2>
              </div>
              <button onClick={() => setSelectedTaskId(null)} className="ml-auto rounded-md p-1.5 text-slate-400 hover:bg-slate-100" aria-label="Close task">
                <X size={18} />
              </button>
            </div>
            <div className="flex-1 overflow-auto p-5">
              <label className="block text-xs font-bold text-slate-500">
                Task name
                <input
                  value={selectedTask.name}
                  onChange={(event) => updateItem(selectedTask.id, { name: event.target.value })}
                  className="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal text-slate-800 outline-none"
                />
              </label>
              <div className="mt-5 grid grid-cols-2 gap-3">
                <label className="text-xs font-bold text-slate-500">
                  Status
                  <StatusSelect
                    value={selectedTask.status}
                    onChange={(status) => updateItem(selectedTask.id, { status, doneAt: status === "Done" ? new Date().toISOString() : null })}
                  />
                </label>
                <label className="text-xs font-bold text-slate-500">
                  Due date
                  <input
                    type="date"
                    value={selectedTask.dueDate || ""}
                    onChange={(event) => updateItem(selectedTask.id, { dueDate: event.target.value || null })}
                    className="mt-2 h-9 w-full rounded-lg border border-slate-200 px-2 text-xs font-normal text-slate-600 outline-none"
                  />
                </label>
              </div>
              <button
                onClick={() => markDone(selectedTask.id)}
                className="mt-5 h-9 rounded-lg bg-emerald-600 px-4 text-xs font-bold text-white hover:bg-emerald-700"
              >
                Move to Done
              </button>
              <button
                onClick={() => deleteTask(selectedTask.id)}
                className="mt-5 ml-2 h-9 rounded-lg border border-red-200 px-4 text-xs font-bold text-red-600 hover:bg-red-50"
              >
                Delete task
              </button>

              <div className="mt-7 border-t border-slate-100 pt-5">
                <h3 className="mb-4 flex items-center gap-2 text-xs font-bold text-slate-700">
                  <MessageCircle size={15} />
                  Comments
                  <span className="ml-auto rounded-full bg-slate-100 px-2 py-0.5 text-[10px] text-slate-500">{selectedComments.length}</span>
                </h3>
                <div className="space-y-3">
                  {selectedComments.map((comment) => (
                    <div key={comment.id} className="flex gap-2">
                      <div className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-blue-600 text-[9px] font-bold text-white">
                        {comment.authorName.split(" ").map((part) => part[0]).join("").slice(0, 2)}
                      </div>
                      <div className="group min-w-0 flex-1 rounded-lg bg-slate-50 px-3 py-2">
                        <div className="flex items-center text-[10px]">
                          <span className="font-bold text-slate-700">{comment.authorName}</span>
                          <span className="ml-auto text-slate-400">{new Date(comment.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                          <button
                            onClick={() => deleteComment(comment.id)}
                            className="ml-2 hidden h-5 w-5 place-items-center rounded text-slate-400 hover:bg-red-50 hover:text-red-600 group-hover:grid"
                            title="Delete comment"
                          >
                            <Trash2 size={11} />
                          </button>
                        </div>
                        <p className="mt-1 whitespace-pre-wrap break-words text-xs leading-5 text-slate-600">{comment.body}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <form onSubmit={addComment} className="border-t border-slate-200 p-4">
              <div className="flex items-end gap-2 rounded-lg border border-slate-200 p-2">
                <textarea
                  name="comment"
                  rows={2}
                  required
                  wrap="soft"
                  placeholder="Write a comment..."
                  className="flex-1 resize-y whitespace-pre-wrap break-words text-xs leading-5 outline-none"
                />
                <button type="submit" className="mb-0.5 rounded-md bg-blue-600 px-3 py-1.5 text-[11px] font-bold text-white">Send</button>
              </div>
            </form>
          </aside>
        </div>
      )}

      {boardModalOpen && (
        <div
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setBoardModalOpen(false);
          }}
          className="bossfeb-panel-backdrop fixed inset-0 z-50 flex items-center justify-center bg-slate-900/25"
          role="dialog"
          aria-modal="true"
        >
          <form onSubmit={handleNewBoard} onMouseDown={(event) => event.stopPropagation()} className="bossfeb-modal-enter w-[420px] rounded-xl border border-slate-200 bg-white p-5 shadow-2xl">
            <div className="mb-5 flex items-center">
              <h2 className="text-lg font-bold text-slate-900">Create board</h2>
              <button type="button" onClick={() => setBoardModalOpen(false)} className="ml-auto rounded-md p-1.5 text-slate-400 hover:bg-slate-100" aria-label="Close">
                <X size={18} />
              </button>
            </div>
            <label className="block text-xs font-bold text-slate-600">
              Board name
              <input name="boardName" autoFocus required placeholder="e.g. Marketing team" className="mt-2 h-11 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal outline-none focus:border-violet-400" />
            </label>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={() => setBoardModalOpen(false)} className="h-9 rounded-lg border border-slate-200 px-4 text-xs font-bold text-slate-600">Cancel</button>
              <button type="submit" className="h-9 rounded-lg bg-blue-600 px-4 text-xs font-bold text-white hover:bg-blue-700">Create board</button>
            </div>
          </form>
        </div>
      )}

      {inviteModalOpen && (
        <div
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setInviteModalOpen(false);
          }}
          className="bossfeb-panel-backdrop fixed inset-0 z-50 flex items-center justify-center bg-slate-900/25"
          role="dialog"
          aria-modal="true"
        >
          <form onSubmit={handleInvite} onMouseDown={(event) => event.stopPropagation()} className="bossfeb-modal-enter w-[440px] rounded-xl border border-slate-200 bg-white p-5 shadow-2xl">
            <div className="mb-4 flex items-center">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Invite people</h2>
                <p className="mt-1 text-xs text-slate-400">Add teammates to {activeBoard.name}</p>
              </div>
              <button type="button" onClick={() => setInviteModalOpen(false)} className="ml-auto rounded-md p-1.5 text-slate-400 hover:bg-slate-100" aria-label="Close">
                <X size={18} />
              </button>
            </div>
            <label className="block text-xs font-bold text-slate-600">
              Email address
              <div className="mt-2 flex h-11 items-center gap-2 rounded-lg border border-slate-200 px-3">
                <Mail size={15} className="text-slate-400" />
                <input name="email" type="email" required placeholder="person@company.com" className="w-full text-sm font-normal outline-none" />
              </div>
            </label>
            <div className="mt-4">
              <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">Workspace people</div>
              <div className="flex flex-wrap gap-2">
                {members.map((member) => (
                  <span key={member} className="group flex items-center rounded-full border border-slate-200 bg-slate-50 pl-2.5 pr-1 text-xs font-semibold text-slate-600">
                    {member}
                    <button
                      type="button"
                      onClick={() => removeMember(member)}
                      className="ml-1 grid h-5 w-5 place-items-center rounded-full text-slate-400 hover:bg-red-50 hover:text-red-600"
                      title={`Remove ${member}`}
                    >
                      <X size={11} />
                    </button>
                  </span>
                ))}
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={() => setInviteModalOpen(false)} className="h-9 rounded-lg border border-slate-200 px-4 text-xs font-bold text-slate-600">Cancel</button>
              <button type="submit" className="h-9 rounded-lg bg-blue-600 px-4 text-xs font-bold text-white hover:bg-blue-700">Invite</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
