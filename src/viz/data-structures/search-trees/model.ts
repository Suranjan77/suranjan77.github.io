export type TreeNode = { key: number; left: TreeNode | null; right: TreeNode | null };

function addNode(root: TreeNode | null, key: number): TreeNode {
  if (!root) return { key, left: null, right: null };
  if (key < root.key) return { ...root, left: addNode(root.left, key) };
  if (key > root.key) return { ...root, right: addNode(root.right, key) };
  return root;
}

export function makeTree(keys: readonly number[]) {
  return keys.reduce<TreeNode | null>((root, key) => addNode(root, key), null);
}

/** A root occupies one level. Only links between levels count towards the length of a path. */
export function levels(root: TreeNode | null): number {
  return root ? 1 + Math.max(levels(root.left), levels(root.right)) : 0;
}

export function nodePath(root: TreeNode | null, target: number) {
  const path: number[] = [];
  while (root) {
    path.push(root.key);
    if (root.key === target) break;
    root = target < root.key ? root.left : root.right;
  }
  return path;
}
