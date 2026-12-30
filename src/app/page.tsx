import BoardApp from "@/components/board-app";
import { seedBoard, seedGroups, seedItems, seedWorkspace } from "@/lib/seed";
import { createServerClient } from "@/lib/supabase/server";

export const instant = false;

export default async function Home() {
  const supabase = createServerClient();
  if (!supabase) {
    return (
      <BoardApp
        workspace={seedWorkspace}
        board={seedBoard}
        initialGroups={seedGroups}
        initialItems={seedItems}
      />
    );
  }

  const { data: workspaces } = await supabase
    .from("workspaces")
    .select("*")
    .order("created_at")
    .limit(1);

  if (!workspaces?.length) {
    return (
      <BoardApp
        workspace={seedWorkspace}
        board={seedBoard}
        initialGroups={seedGroups}
        initialItems={seedItems}
      />
    );
  }

  const workspace = workspaces[0];
  const { data: boards } = await supabase
    .from("boards")
    .select("*")
    .eq("workspace_id", workspace.id)
    .order("created_at")
    .limit(1);

  if (!boards?.length) {
    return (
      <BoardApp
        workspace={seedWorkspace}
        board={seedBoard}
        initialGroups={seedGroups}
        initialItems={seedItems}
      />
    );
  }

  const board = boards[0];
  const [{ data: groups }, { data: items }] = await Promise.all([
    supabase
      .from("board_groups")
      .select("*")
      .eq("board_id", board.id)
      .order("position"),
    supabase
      .from("board_items")
      .select("*")
      .eq("board_id", board.id)
      .order("position"),
  ]);

  return (
    <BoardApp
      workspace={{
        id: workspace.id,
        name: workspace.name,
        slug: workspace.slug,
        createdAt: workspace.created_at,
      }}
      board={{
        id: board.id,
        workspaceId: board.workspace_id,
        name: board.name,
        description: board.description ?? undefined,
        createdAt: board.created_at,
      }}
      initialGroups={(groups ?? seedGroups).map((group) => ({
        id: group.id,
        boardId: group.board_id,
        name: group.name,
        color: group.color,
        collapsed: group.collapsed,
        position: group.position,
      }))}
      initialItems={(items ?? seedItems).map((item) => ({
        id: item.id,
        boardId: item.board_id,
        groupId: item.group_id,
        name: item.name,
        ownerName: item.owner_name,
        ownerInitials: item.owner_initials,
        ownerColor: item.owner_color,
        status: item.status,
        priority: item.priority,
        dueDate: item.due_date,
        position: item.position,
      }))}
    />
  );
}
