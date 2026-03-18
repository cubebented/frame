import {
  ChevronDown,
  ChevronRight,
  FolderPlus,
  LogOut,
  MoreHorizontal,
  PanelLeft,
  PanelLeftClose,
  Pencil,
  Plus,
  Search,
  SquarePen,
  Trash2,
  X,
  FolderOpen,
  FolderClosed,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ChatThread, ConversationFolder } from "../types";

const MIN_WIDTH = 200;
const MAX_WIDTH = 400;

type SidebarProps = {
  isOpen: boolean;
  isAnimating?: boolean;
  width: number;
  onWidthChange: (width: number) => void;
  chats: ChatThread[];
  activeChatId: string | null;
  onToggle: () => void;
  onSelectChat: (chatId: string) => void;
  onNewChat: () => void;
  onDeleteChat: (chatId: string) => void;
  onRenameChat: (chatId: string, newTitle: string) => void;
  folders: ConversationFolder[];
  onCreateFolder: (name: string) => void;
  onDeleteFolder: (folderId: string) => void;
  onRenameFolder: (folderId: string, newName: string) => void;
  onMoveToFolder: (chatId: string, folderId: string | undefined) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  user?: { username: string; email: string };
  onSignOut?: () => void;
  onOpenSettings?: () => void;
};

export function Sidebar({
  isOpen,
  isAnimating = false,
  width,
  onWidthChange,
  chats,
  activeChatId,
  onToggle,
  onSelectChat,
  onNewChat,
  onDeleteChat,
  onRenameChat,
  folders,
  onCreateFolder,
  onDeleteFolder,
  onRenameFolder,
  onMoveToFolder,
  searchQuery,
  onSearchChange,
  user,
  onSignOut,
  onOpenSettings,
}: SidebarProps) {
  const dragging = useRef(false);
  const startX = useRef(0);
  const startWidth = useRef(0);

  const [contextMenu, setContextMenu] = useState<{ chatId: string; x: number; y: number } | null>(null);
  const [folderContextMenu, setFolderContextMenu] = useState<{ folderId: string; x: number; y: number } | null>(null);
  const [renamingChatId, setRenamingChatId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [renamingFolderId, setRenamingFolderId] = useState<string | null>(null);
  const [renameFolderValue, setRenameFolderValue] = useState("");
  const [collapsedFolders, setCollapsedFolders] = useState<Set<string>>(new Set());
  const [searchOpen, setSearchOpen] = useState(false);
  const [creatingFolder, setCreatingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");

  const searchInputRef = useRef<HTMLInputElement>(null);
  const renameInputRef = useRef<HTMLInputElement>(null);
  const renameFolderInputRef = useRef<HTMLInputElement>(null);
  const newFolderInputRef = useRef<HTMLInputElement>(null);
  const contextMenuRef = useRef<HTMLDivElement>(null);

  // Close context menu on outside click
  useEffect(() => {
    if (!contextMenu && !folderContextMenu) return;
    const handler = (e: MouseEvent) => {
      if (contextMenuRef.current && !contextMenuRef.current.contains(e.target as Node)) {
        setContextMenu(null);
        setFolderContextMenu(null);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [contextMenu, folderContextMenu]);

  // Focus rename input
  useEffect(() => {
    if (renamingChatId) renameInputRef.current?.focus();
  }, [renamingChatId]);

  useEffect(() => {
    if (renamingFolderId) renameFolderInputRef.current?.focus();
  }, [renamingFolderId]);

  useEffect(() => {
    if (creatingFolder) newFolderInputRef.current?.focus();
  }, [creatingFolder]);

  useEffect(() => {
    if (searchOpen) searchInputRef.current?.focus();
  }, [searchOpen]);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent) => {
      if (!isOpen) return;
      e.preventDefault();
      dragging.current = true;
      startX.current = e.clientX;
      startWidth.current = width;
      document.body.style.cursor = "col-resize";
      document.body.style.userSelect = "none";

      const onMove = (ev: PointerEvent) => {
        if (!dragging.current) return;
        const delta = ev.clientX - startX.current;
        const next = Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, startWidth.current + delta));
        onWidthChange(next);
      };

      const onUp = () => {
        dragging.current = false;
        document.body.style.cursor = "";
        document.body.style.userSelect = "";
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
      };

      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
    },
    [isOpen, width, onWidthChange],
  );

  function handleContextMenu(e: React.MouseEvent, chatId: string) {
    e.preventDefault();
    setContextMenu({ chatId, x: e.clientX, y: e.clientY });
    setFolderContextMenu(null);
  }

  function handleFolderContextMenu(e: React.MouseEvent, folderId: string) {
    e.preventDefault();
    setFolderContextMenu({ folderId, x: e.clientX, y: e.clientY });
    setContextMenu(null);
  }

  function startRename(chatId: string) {
    const chat = chats.find((c) => c.id === chatId);
    if (!chat) return;
    setRenamingChatId(chatId);
    setRenameValue(chat.title);
    setContextMenu(null);
  }

  function commitRename() {
    if (renamingChatId && renameValue.trim()) {
      onRenameChat(renamingChatId, renameValue.trim());
    }
    setRenamingChatId(null);
    setRenameValue("");
  }

  function startFolderRename(folderId: string) {
    const folder = folders.find((f) => f.id === folderId);
    if (!folder) return;
    setRenamingFolderId(folderId);
    setRenameFolderValue(folder.name);
    setFolderContextMenu(null);
  }

  function commitFolderRename() {
    if (renamingFolderId && renameFolderValue.trim()) {
      onRenameFolder(renamingFolderId, renameFolderValue.trim());
    }
    setRenamingFolderId(null);
    setRenameFolderValue("");
  }

  function commitNewFolder() {
    if (newFolderName.trim()) {
      onCreateFolder(newFolderName.trim());
    }
    setCreatingFolder(false);
    setNewFolderName("");
  }

  function toggleFolder(folderId: string) {
    setCollapsedFolders((prev) => {
      const next = new Set(prev);
      if (next.has(folderId)) next.delete(folderId);
      else next.add(folderId);
      return next;
    });
  }

  // Filter chats by search
  const filteredChats = searchQuery.trim()
    ? chats.filter((c) => c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.messages.some((m) => m.content.toLowerCase().includes(searchQuery.toLowerCase())))
    : chats;

  // Group by folder
  const unfolderedChats = filteredChats.filter((c) => !c.folderId);
  const folderGroups = folders.map((folder) => ({
    folder,
    chats: filteredChats.filter((c) => c.folderId === folder.id),
  }));

  function renderChatItem(chat: ChatThread) {
    const isActive = chat.id === activeChatId;
    const isRenaming = renamingChatId === chat.id;

    return (
      <div
        key={chat.id}
        className={`chat-item-wrap ${isActive ? "chat-item-wrap-active" : ""}`}
        onContextMenu={(e) => handleContextMenu(e, chat.id)}
      >
        {isRenaming ? (
          <input
            ref={renameInputRef}
            className="chat-item-rename-input"
            value={renameValue}
            onChange={(e) => setRenameValue(e.target.value)}
            onBlur={commitRename}
            onKeyDown={(e) => {
              if (e.key === "Enter") commitRename();
              if (e.key === "Escape") { setRenamingChatId(null); setRenameValue(""); }
            }}
          />
        ) : (
          <button
            className={`chat-item ${isActive ? "chat-item-active" : ""}`}
            type="button"
            onClick={() => onSelectChat(chat.id)}
          >
            <span className="chat-item-title">{chat.title}</span>
          </button>
        )}
        <button
          className="chat-item-more"
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setContextMenu({ chatId: chat.id, x: e.clientX, y: e.clientY });
          }}
          aria-label="More options"
        >
          <MoreHorizontal size={14} />
        </button>
      </div>
    );
  }

  return (
    <aside
      className={`sidebar ${isOpen ? "" : "sidebar-closed"} ${isAnimating ? "sidebar-animating" : ""}`}
      style={isOpen ? { width } : undefined}
    >
      <div className="sidebar-inner" style={isOpen ? { width } : undefined}>
        <div className="sidebar-header">
          <button
            className="sidebar-toggle"
            type="button"
            onClick={onToggle}
            aria-label={isOpen ? "Close sidebar" : "Open sidebar"}
          >
            {isOpen ? <PanelLeftClose size={18} /> : <PanelLeft size={18} />}
          </button>
          <div className="sidebar-header-actions">
            <button
              className="sidebar-toggle"
              type="button"
              onClick={() => {
                setSearchOpen((v) => !v);
                if (searchOpen) onSearchChange("");
              }}
              aria-label="Search conversations"
            >
              <Search size={16} />
            </button>
            <button
              className="sidebar-toggle"
              type="button"
              onClick={() => setCreatingFolder(true)}
              aria-label="New folder"
            >
              <FolderPlus size={16} />
            </button>
            <button
              className="sidebar-toggle sidebar-new-chat"
              type="button"
              onClick={onNewChat}
              aria-label="New chat"
            >
              <SquarePen size={18} />
            </button>
          </div>
        </div>

        {/* Search bar */}
        {searchOpen && isOpen && (
          <div className="sidebar-search">
            <Search size={14} className="sidebar-search-icon" />
            <input
              ref={searchInputRef}
              className="sidebar-search-input"
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search conversations..."
              onKeyDown={(e) => {
                if (e.key === "Escape") { setSearchOpen(false); onSearchChange(""); }
              }}
            />
            {searchQuery && (
              <button
                className="sidebar-search-clear"
                type="button"
                onClick={() => onSearchChange("")}
              >
                <X size={12} />
              </button>
            )}
          </div>
        )}

        {/* New folder input */}
        {creatingFolder && isOpen && (
          <div className="sidebar-new-folder">
            <FolderOpen size={14} className="sidebar-new-folder-icon" />
            <input
              ref={newFolderInputRef}
              className="sidebar-new-folder-input"
              type="text"
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              placeholder="Folder name..."
              onBlur={commitNewFolder}
              onKeyDown={(e) => {
                if (e.key === "Enter") commitNewFolder();
                if (e.key === "Escape") { setCreatingFolder(false); setNewFolderName(""); }
              }}
            />
          </div>
        )}

        <div className="chat-list">
          {filteredChats.length === 0 && folders.length === 0 && !searchQuery ? (
            <div className="chat-list-empty">
              <p>No conversations yet</p>
              <p>Start a new chat to get going</p>
            </div>
          ) : filteredChats.length === 0 && searchQuery ? (
            <div className="chat-list-empty">
              <p>No results found</p>
              <p>Try a different search term</p>
            </div>
          ) : (
            <>
              {/* Folders */}
              {folderGroups.map(({ folder, chats: folderChats }) => {
                if (folderChats.length === 0 && searchQuery.trim()) return null;
                const isCollapsed = collapsedFolders.has(folder.id);
                return (
                  <div key={folder.id} className="sidebar-folder">
                    <div
                      className="sidebar-folder-header"
                      onContextMenu={(e) => handleFolderContextMenu(e, folder.id)}
                    >
                      <button
                        type="button"
                        className="sidebar-folder-toggle"
                        onClick={() => toggleFolder(folder.id)}
                      >
                        {isCollapsed ? <ChevronRight size={12} /> : <ChevronDown size={12} />}
                        {isCollapsed ? <FolderClosed size={13} /> : <FolderOpen size={13} />}
                        {renamingFolderId === folder.id ? (
                          <input
                            ref={renameFolderInputRef}
                            className="sidebar-folder-rename-input"
                            value={renameFolderValue}
                            onChange={(e) => setRenameFolderValue(e.target.value)}
                            onClick={(e) => e.stopPropagation()}
                            onBlur={commitFolderRename}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") commitFolderRename();
                              if (e.key === "Escape") { setRenamingFolderId(null); }
                            }}
                          />
                        ) : (
                          <span className="sidebar-folder-name">{folder.name}</span>
                        )}
                      </button>
                      <span className="sidebar-folder-count">{folderChats.length}</span>
                    </div>
                    {!isCollapsed && (
                      <div className="sidebar-folder-chats">
                        {folderChats.map(renderChatItem)}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Unfoldered chats */}
              {unfolderedChats.map(renderChatItem)}
            </>
          )}
        </div>

        {isOpen && user && (
          <div className="sidebar-account">
          <button
            type="button"
            className="sidebar-account-btn"
            onClick={onOpenSettings}
          >
            <div className="sidebar-account-avatar">
              {user.username[0]}
            </div>
            <span className="sidebar-account-name">
              {user.username}
            </span>
          </button>
          {onSignOut && (
            <button
              type="button"
              className="sidebar-account-action"
              onClick={onSignOut}
              title="Sign out"
            >
              <LogOut size={15} />
            </button>
          )}
        </div>
        )}
      </div>

      {isOpen && (
        <div
          className="sidebar-resize-handle"
          onPointerDown={handlePointerDown}
        />
      )}

      {/* Chat context menu */}
      {contextMenu && (
        <div
          ref={contextMenuRef}
          className="context-menu"
          style={{ top: contextMenu.y, left: contextMenu.x }}
        >
          <button
            className="context-menu-item"
            type="button"
            onClick={() => startRename(contextMenu.chatId)}
          >
            <Pencil size={13} />
            <span>Rename</span>
          </button>
          {folders.length > 0 && (
            <>
              <div className="context-menu-separator" />
              <div className="context-menu-label">Move to folder</div>
              {folders.map((f) => (
                <button
                  key={f.id}
                  className="context-menu-item"
                  type="button"
                  onClick={() => {
                    onMoveToFolder(contextMenu.chatId, f.id);
                    setContextMenu(null);
                  }}
                >
                  <FolderClosed size={13} />
                  <span>{f.name}</span>
                </button>
              ))}
              {chats.find((c) => c.id === contextMenu.chatId)?.folderId && (
                <button
                  className="context-menu-item"
                  type="button"
                  onClick={() => {
                    onMoveToFolder(contextMenu.chatId, undefined);
                    setContextMenu(null);
                  }}
                >
                  <X size={13} />
                  <span>Remove from folder</span>
                </button>
              )}
            </>
          )}
          <div className="context-menu-separator" />
          <button
            className="context-menu-item context-menu-item-danger"
            type="button"
            onClick={() => {
              onDeleteChat(contextMenu.chatId);
              setContextMenu(null);
            }}
          >
            <Trash2 size={13} />
            <span>Delete</span>
          </button>
        </div>
      )}

      {/* Folder context menu */}
      {folderContextMenu && (
        <div
          ref={contextMenuRef}
          className="context-menu"
          style={{ top: folderContextMenu.y, left: folderContextMenu.x }}
        >
          <button
            className="context-menu-item"
            type="button"
            onClick={() => startFolderRename(folderContextMenu.folderId)}
          >
            <Pencil size={13} />
            <span>Rename folder</span>
          </button>
          <div className="context-menu-separator" />
          <button
            className="context-menu-item context-menu-item-danger"
            type="button"
            onClick={() => {
              onDeleteFolder(folderContextMenu.folderId);
              setFolderContextMenu(null);
            }}
          >
            <Trash2 size={13} />
            <span>Delete folder</span>
          </button>
        </div>
      )}
    </aside>
  );
}
