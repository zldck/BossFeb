export type Workspace = {
  id: string;
  name: string;
  slug: string;
  createdAt: string;
};

export type Board = {
  id: string;
  workspaceId: string;
  name: string;
  description?: string;
  createdAt: string;
};

export type ItemStatus =
  | "Working on it"
  | "Done"
  | "Stuck"
  | "Not Started";

export type Priority = "Critical" | "High" | "Medium" | "Low";

export type BoardItem = {
  id: string;
  boardId: string;
  groupId: string;
  name: string;
  ownerName: string;
  ownerInitials: string;
  ownerColor: string;
  status: ItemStatus;
  priority: Priority;
  dueDate: string | null;
  position: number;
  description?: string;
  assigneeId?: string | null;
  doneAt?: string | null;
  archived?: boolean;
};

export type TaskComment = {
  id: string;
  itemId: string;
  userId: string;
  authorName: string;
  body: string;
  createdAt: string;
};

export type Profile = {
  id: string;
  fullName: string;
  initials: string;
  avatarColor: string;
};

export type BoardGroup = {
  id: string;
  boardId: string;
  name: string;
  color: string;
  collapsed?: boolean;
  position: number;
};

