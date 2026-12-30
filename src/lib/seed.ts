import type {
  Board,
  BoardGroup,
  BoardItem,
  Workspace,
} from "@/types/board";

export const seedWorkspace: Workspace = {
  id: "workspace-bossfeb",
  name: "BossFeb Studio",
  slug: "bossfeb",
  createdAt: "2026-01-01T00:00:00Z",
};

export const seedBoard: Board = {
  id: "board-launch",
  workspaceId: seedWorkspace.id,
  name: "Website Launch",
  description: "Plan and track the next product launch",
  createdAt: "2026-01-01T00:00:00Z",
};

export const seedGroups: BoardGroup[] = [
  {
    id: "group-this-week",
    boardId: seedBoard.id,
    name: "This Week",
    color: "#6d5dfc",
    position: 0,
  },
  {
    id: "group-next-week",
    boardId: seedBoard.id,
    name: "Next Week",
    color: "#00aaff",
    position: 1,
  },
];

export const seedItems: BoardItem[] = [
  {
    id: "item-1",
    boardId: seedBoard.id,
    groupId: "group-this-week",
    name: "Finalize campaign brief",
    ownerName: "",
    ownerInitials: "",
    ownerColor: "#94a3b8",
    status: "Working on it",
    priority: "Critical",
    dueDate: "2026-12-31",
    position: 0,
  },
  {
    id: "item-2",
    boardId: seedBoard.id,
    groupId: "group-this-week",
    name: "Review landing page copy",
    ownerName: "",
    ownerInitials: "",
    ownerColor: "#94a3b8",
    status: "Done",
    priority: "High",
    dueDate: "2026-12-28",
    position: 1,
  },
  {
    id: "item-3",
    boardId: seedBoard.id,
    groupId: "group-this-week",
    name: "Prepare launch assets",
    ownerName: "",
    ownerInitials: "",
    ownerColor: "#94a3b8",
    status: "Stuck",
    priority: "Medium",
    dueDate: "2027-01-02",
    position: 2,
  },
  {
    id: "item-4",
    boardId: seedBoard.id,
    groupId: "group-next-week",
    name: "Set up analytics events",
    ownerName: "",
    ownerInitials: "",
    ownerColor: "#94a3b8",
    status: "Not Started",
    priority: "High",
    dueDate: "2027-01-06",
    position: 0,
  },
  {
    id: "item-5",
    boardId: seedBoard.id,
    groupId: "group-next-week",
    name: "Schedule customer emails",
    ownerName: "",
    ownerInitials: "",
    ownerColor: "#94a3b8",
    status: "Working on it",
    priority: "Low",
    dueDate: "2027-01-08",
    position: 1,
  },
];

