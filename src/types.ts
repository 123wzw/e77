export interface OpID {
  replica: string;
  lamport: number;
}

export type OperationType =
  | { type: 'Insert'; position: number; content: string }
  | { type: 'Delete'; position: number; length: number }
  | { type: 'BinaryInsert'; offset: number; bytes: number[] }
  | { type: 'BinaryDelete'; offset: number; length: number };

export interface Operation {
  id: OpID;
  parent_id?: OpID;
  op_type: OperationType;
  timestamp: string;
  file_path: string;
}

export interface Commit {
  id: string;
  parent_ids: string[];
  author: string;
  timestamp: string;
  message: string;
  operations: Operation[];
  file_tree: Record<string, FileEntry>;
}

export interface FileEntry {
  path: string;
  hash: string;
  size: number;
  is_binary: boolean;
}

export interface RepositoryStatus {
  staged_files: string[];
  modified_files: string[];
  untracked_files: string[];
}

export interface FileNode {
  name: string;
  path: string;
  type: 'file' | 'directory';
  children?: FileNode[];
}

export interface ConflictBranchInfo {
  branch_name: string;
  replica_id: string;
  timestamp: string;
  content_hash: string;
  size: number;
}

export interface FileContentResponse {
  content: string;
  is_binary: boolean;
  has_conflicts: boolean;
  conflicts: ConflictBranchInfo[];
}

export interface FileNodeInfo {
  name: string;
  path: string;
  file_type: 'file' | 'directory';
  children_count?: number;
  size: number;
}

export type DiffChangeType = 'Unchanged' | 'Added' | 'Removed' | 'Modified';

export interface DiffLine {
  line_number: number;
  content: string;
  change_type: DiffChangeType;
  old_line_number: number | null;
}

export interface DiffResult {
  lines: DiffLine[];
  additions: number;
  deletions: number;
}

export interface MergeConflict {
  start_line: number;
  end_line: number;
  local_content: string[];
  remote_content: string[];
  base_content: string[];
}

export interface MergeResult {
  merged_content: string;
  has_conflicts: boolean;
  conflicts: MergeConflict[];
}

export interface FileVersion {
  version_id: string;
  commit_id: string | null;
  author: string;
  timestamp: string;
  message: string;
  content: string;
  content_hash: string;
  parent_version_id: string | null;
}

export interface RollbackResult {
  success: boolean;
  old_version_id: string;
  new_version_id: string;
  diff: string;
}
