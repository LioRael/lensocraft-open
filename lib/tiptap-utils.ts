import type { Node as PMNode } from "@tiptap/pm/model";
import type { Transaction } from "@tiptap/pm/state";
import {
  AllSelection,
  NodeSelection,
  Selection,
  TextSelection,
} from "@tiptap/pm/state";
import { CellSelection, cellAround } from "@tiptap/pm/tables";
import { findParentNodeClosestToPos } from "@tiptap/react";
import type { Editor, NodeWithPos } from "@tiptap/react";

// 5MB
export const MAX_FILE_SIZE = 5 * 1024 * 1024;

export const MAC_SYMBOLS: Record<string, string> = {
  alt: "⌥",
  backspace: "Del",
  capslock: "⇪",
  command: "⌘",
  control: "⌃",
  ctrl: "⌃",
  delete: "⌦",
  enter: "⏎",
  escape: "⎋",
  meta: "⌘",
  mod: "⌘",
  option: "⌥",
  shift: "⇧",
} as const;

export const SR_ONLY = {
  borderWidth: 0,
  clip: "rect(0, 0, 0, 0)",
  height: "1px",
  margin: "-1px",
  overflow: "hidden",
  padding: 0,
  position: "absolute",
  whiteSpace: "nowrap",
  width: "1px",
} as const;

export const cn = (
  ...classes: (string | boolean | undefined | null)[]
): string => classes.filter(Boolean).join(" ");

/**
 * Determines if the current platform is macOS
 * @returns {boolean} boolean indicating if the current platform is Mac
 */
export const isMac = (): boolean =>
  typeof navigator !== "undefined" &&
  navigator.platform.toLowerCase().includes("mac");

/**
 * Formats a shortcut key based on the platform (Mac or non-Mac)
 * @param {string} key - The key to format (e.g., "ctrl", "alt", "shift")
 * @param {boolean} isMacPlatform - Boolean indicating if the platform is Mac
 * @param {boolean} capitalize - Whether to capitalize the key (default: true)
 * @returns {string} Formatted shortcut key symbol
 */
export const formatShortcutKey = (
  key: string,
  isMacPlatform: boolean,
  capitalize = true
): string => {
  if (isMacPlatform) {
    const lowerKey = key.toLowerCase();
    return MAC_SYMBOLS[lowerKey] || (capitalize ? key.toUpperCase() : key);
  }

  return capitalize ? key.charAt(0).toUpperCase() + key.slice(1) : key;
};

/**
 * Parses a shortcut key string into an array of formatted key symbols
 * @param {string | undefined} props.shortcutKeys - The string of shortcut keys (e.g., "ctrl-alt-shift")
 * @param {string} [props.delimiter] - The delimiter used to split the keys (default: "-")
 * @param {boolean} [props.capitalize] - Whether to capitalize the keys (default: true)
 * @returns {string[]} Array of formatted shortcut key symbols
 */
export const parseShortcutKeys = (props: {
  shortcutKeys: string | undefined;
  delimiter?: string;
  capitalize?: boolean;
}): string[] => {
  const { shortcutKeys, delimiter = "+", capitalize = true } = props;

  if (!shortcutKeys) {
    return [];
  }

  return shortcutKeys
    .split(delimiter)
    .map((key) => key.trim())
    .map((key) => formatShortcutKey(key, isMac(), capitalize));
};

/**
 * Checks if a mark exists in the editor schema
 * @param {string} markName - The name of the mark to check
 * @param {Editor | null} editor - The editor instance
 * @returns {boolean} boolean indicating if the mark exists in the schema
 */
export const isMarkInSchema = (
  markName: string,
  editor: Editor | null
): boolean => {
  if (!editor?.schema) {
    return false;
  }
  return editor.schema.spec.marks.get(markName) !== undefined;
};

/**
 * Checks if a node exists in the editor schema
 * @param {string} nodeName - The name of the node to check
 * @param {Editor | null} editor - The editor instance
 * @returns {boolean} boolean indicating if the node exists in the schema
 */
export const isNodeInSchema = (
  nodeName: string,
  editor: Editor | null
): boolean => {
  if (!editor?.schema) {
    return false;
  }
  return editor.schema.spec.nodes.get(nodeName) !== undefined;
};

/**
 * Moves the focus to the next node in the editor
 * @param {Editor} editor - The editor instance
 * @returns {boolean} boolean indicating if the focus was moved
 */
const buildParagraphTransaction = (state: {
  tr: Transaction;
  doc: PMNode;
  schema: { nodes: Record<string, { create: () => PMNode }> };
}): Transaction => {
  const end = state.doc.content.size;
  const para = state.schema.nodes.paragraph.create();
  const tr = state.tr.insert(end, para);
  const $inside = tr.doc.resolve(end + 1);
  return tr.setSelection(TextSelection.near($inside)).scrollIntoView();
};

const appendParagraphAndFocus = (editor: Editor): boolean => {
  const { state, view } = editor;
  if (!state.schema.nodes.paragraph) {
    console.warn("No paragraph node type found in schema.");
    return false;
  }
  view.dispatch(buildParagraphTransaction(state));
  return true;
};

export const focusNextNode = (editor: Editor) => {
  const { state, view } = editor;
  const nextSel = Selection.findFrom(state.selection.$to, 1, true);

  if (nextSel) {
    view.dispatch(state.tr.setSelection(nextSel).scrollIntoView());
    return true;
  }

  return appendParagraphAndFocus(editor);
};

/**
 * Checks if a value is a valid number (not null, undefined, or NaN)
 * @param {number | null | undefined} value - The value to check
 * @returns {boolean} boolean indicating if the value is a valid number
 */
export const isValidPosition = (
  pos: number | null | undefined
): pos is number => typeof pos === "number" && pos >= 0;

/**
 * Checks if one or more extensions are registered in the Tiptap editor.
 * @param {Editor | null} editor - The Tiptap editor instance
 * @param {string | string[]} extensionNames - A single extension name or an array of names to check
 * @returns {boolean} True if at least one of the extensions is available, false otherwise
 */
export const isExtensionAvailable = (
  editor: Editor | null,
  extensionNames: string | string[]
): boolean => {
  if (!editor) {
    return false;
  }

  const names = Array.isArray(extensionNames)
    ? extensionNames
    : [extensionNames];

  const found = names.some((name) =>
    editor.extensionManager.extensions.some((ext) => ext.name === name)
  );

  if (!found) {
    console.warn(
      `None of the extensions [${names.join(", ")}] were found in the editor schema. Ensure they are included in the editor configuration.`
    );
  }

  return found;
};

/**
 * Finds a node at the specified position with error handling
 * @param {Editor} editor The Tiptap editor instance
 * @param {number} position The position in the document to find the node
 * @returns {PMNode | null} The node at the specified position, or null if not found
 */
export const findNodeAtPosition = (
  editor: Editor,
  position: number
): PMNode | null => {
  try {
    const node = editor.state.doc.nodeAt(position);
    if (!node) {
      console.warn(`No node found at position ${position}`);
      return null;
    }
    return node;
  } catch (error) {
    console.error(`Error getting node at position ${position}:`, error);
    return null;
  }
};

/**
 * Finds the position and instance of a node in the document
 * @param {{ editor: Editor | null; node?: PMNode | null; nodePos?: number | null }} props Object containing editor, node (optional), and nodePos (optional)
 * @param {Editor | null} props.editor The Tiptap editor instance
 * @param {PMNode | null} [props.node] The node to find (optional if nodePos is provided)
 * @param {number | null} [props.nodePos] The position of the node to find (optional if node is provided)
 * @returns {{ pos: number; node: PMNode } | null} An object with the position and node, or null if not found
 */
const findNodeByReference = (
  doc: PMNode,
  node: PMNode
): { pos: number; node: PMNode } | null => {
  let foundPos = -1;
  let foundNode: PMNode | null = null;

  doc.descendants((currentNode, pos) => {
    if (currentNode === node) {
      foundPos = pos;
      foundNode = currentNode;
      return false;
    }
    return true;
  });

  if (foundPos !== -1 && foundNode !== null) {
    return { node: foundNode, pos: foundPos };
  }
  return null;
};

const findByPositionFallback = (
  editor: Editor,
  nodePos: number | null | undefined
): { pos: number; node: PMNode } | null => {
  if (!isValidPosition(nodePos)) {
    return null;
  }
  const nodeAtPos = findNodeAtPosition(editor, nodePos);
  return nodeAtPos ? { node: nodeAtPos, pos: nodePos } : null;
};

export const findNodePosition = (props: {
  editor: Editor | null;
  node?: PMNode | null;
  nodePos?: number | null;
}): { pos: number; node: PMNode } | null => {
  const { editor, node, nodePos } = props;
  if (!(editor && editor.state?.doc)) {
    return null;
  }

  const hasValidNode = node !== undefined && node !== null;
  if (!(hasValidNode || isValidPosition(nodePos))) {
    return null;
  }

  const found = hasValidNode
    ? findNodeByReference(editor.state.doc, node)
    : null;
  return found ?? findByPositionFallback(editor, nodePos);
};

/**
 * Determines whether the current selection contains a node whose type matches
 * any of the provided node type names.
 * @param {Editor | null} editor Tiptap editor instance
 * @param {string[]} nodeTypeNames List of node type names to match against
 * @param {boolean} checkAncestorNodes Whether to check ancestor node types up the depth chain
 */
const hasMatchingAncestor = (
  selection: Selection,
  nodeTypeNames: string[]
): boolean => {
  const { $from } = selection;
  for (let { depth } = $from; depth > 0; depth -= 1) {
    const ancestorNode = $from.node(depth);
    if (nodeTypeNames.includes(ancestorNode.type.name)) {
      return true;
    }
  }
  return false;
};

export const isNodeTypeSelected = (
  editor: Editor | null,
  nodeTypeNames: string[] = [],
  checkAncestorNodes = false
): boolean => {
  const selection = editor?.state?.selection;
  if (!selection || selection.empty) {
    return false;
  }

  if (selection instanceof NodeSelection) {
    return selection.node
      ? nodeTypeNames.includes(selection.node.type.name)
      : false;
  }

  return checkAncestorNodes
    ? hasMatchingAncestor(selection, nodeTypeNames)
    : false;
};

/**
 * Check whether the current selection is fully within nodes
 * whose type names are in the provided `types` list.
 *
 * - NodeSelection → checks the selected node.
 * - Text/AllSelection → ensures all textblocks within [from, to) are allowed.
 */
const allTextblocksAllowed = (
  state: { doc: PMNode },
  selection: TextSelection | AllSelection,
  allowed: Set<string>
): boolean => {
  let valid = true;
  state.doc.nodesBetween(selection.from, selection.to, (node) => {
    if (node.isTextblock && !allowed.has(node.type.name)) {
      valid = false;
      return false;
    }
    return valid;
  });
  return valid;
};

export const selectionWithinConvertibleTypes = (
  editor: Editor,
  types: string[] = []
): boolean => {
  if (!editor || types.length === 0) {
    return false;
  }

  const { selection } = editor.state;
  const allowed = new Set(types);

  if (selection instanceof NodeSelection) {
    const nodeType = selection.node?.type?.name;
    return !!nodeType && allowed.has(nodeType);
  }

  if (selection instanceof TextSelection || selection instanceof AllSelection) {
    return allTextblocksAllowed(editor.state, selection, allowed);
  }

  return false;
};

/**
 * Handles image upload with progress tracking and abort capability
 * @param {File} file The file to upload
 * @param {(event: { progress: number }) => void} [onProgress] Optional callback for tracking upload progress
 * @param {AbortSignal} [abortSignal] Optional AbortSignal for cancelling the upload
 * @returns {Promise<string>} Promise resolving to the URL of the uploaded image
 */
export const handleImageUpload = async (
  file: File,
  onProgress?: (event: { progress: number }) => void,
  abortSignal?: AbortSignal
): Promise<string> => {
  // Validate file
  if (!file) {
    throw new Error("No file provided");
  }

  if (file.size > MAX_FILE_SIZE) {
    throw new Error(
      `File size exceeds maximum allowed (${MAX_FILE_SIZE / (1024 * 1024)}MB)`
    );
  }

  // For demo/testing: Simulate upload progress. In production, replace the following code
  // with your own upload implementation.
  for (let progress = 0; progress <= 100; progress += 10) {
    if (abortSignal?.aborted) {
      throw new Error("Upload cancelled");
    }
    // oxlint-disable-next-line promise/avoid-new
    await new Promise<void>((resolve) => {
      setTimeout(() => {
        resolve();
      }, 500);
    });
    onProgress?.({ progress });
  }

  return "/images/tiptap-ui-placeholder-image.jpg";
};

interface ProtocolOptions {
  /**
   * The protocol scheme to be registered.
   * @default '''
   * @example 'ftp'
   * @example 'git'
   */
  scheme: string;

  /**
   * If enabled, it allows optional slashes after the protocol.
   * @default false
   * @example true
   */
  optionalSlashes?: boolean;
}

type ProtocolConfig = (ProtocolOptions | string)[];

const ATTR_WHITESPACE =
  // eslint-disable-next-line no-control-regex
  /[\u0000-\u0020\u00A0\u1680\u180E\u2000-\u2029\u205F\u3000]/g;

export const isAllowedUri = (
  uri: string | undefined,
  protocols?: ProtocolConfig
) => {
  const allowedProtocols: string[] = [
    "http",
    "https",
    "ftp",
    "ftps",
    "mailto",
    "tel",
    "callto",
    "sms",
    "cid",
    "xmpp",
  ];

  if (protocols) {
    for (const protocol of protocols) {
      const nextProtocol =
        typeof protocol === "string" ? protocol : protocol.scheme;

      if (nextProtocol) {
        allowedProtocols.push(nextProtocol);
      }
    }
  }

  return (
    !uri ||
    uri.replace(ATTR_WHITESPACE, "").match(
      new RegExp(
        // eslint-disable-next-line no-useless-escape
        `^(?:(?:${allowedProtocols.join("|")}):|[^a-z]|[a-z0-9+.-]+(?:[^a-z+.-:]|$))`,
        "i"
      )
    )
  );
};

export const sanitizeUrl = (
  inputUrl: string,
  baseUrl: string,
  protocols?: ProtocolConfig
): string => {
  try {
    const url = new URL(inputUrl, baseUrl);

    if (isAllowedUri(url.href, protocols)) {
      return url.href;
    }
  } catch {
    // If URL creation fails, it's considered invalid
  }
  return "#";
};

/**
 * Update a single attribute on multiple nodes.
 *
 * @param {Transaction} tr - The transaction to mutate
 * @param {readonly NodeWithPos[]} targets - Array of { node, pos }
 * @param {A} attrName - Attribute key to update
 * @param {V | ((prev: V | undefined) => V | undefined)} next - New value OR updater function receiving previous value
 *               Pass `undefined` to remove the attribute.
 * @returns {boolean} true if at least one node was updated, false otherwise
 */
const omitAttr = (
  attrs: Record<string, unknown>,
  attrName: string
): Record<string, unknown> =>
  Object.fromEntries(Object.entries(attrs).filter(([key]) => key !== attrName));

const resolveNodeAttr = <A extends string, V>(
  currentNode: PMNode,
  attrName: A,
  next: V | ((prev: V | undefined) => V | undefined)
): Record<string, unknown> | null => {
  const prevValue = (currentNode.attrs as Record<string, unknown>)[attrName] as
    | V
    | undefined;
  const resolvedNext =
    typeof next === "function"
      ? (next as (p: V | undefined) => V | undefined)(prevValue)
      : next;

  if (prevValue === resolvedNext) {
    return null;
  }

  return resolvedNext === undefined
    ? omitAttr(currentNode.attrs as Record<string, unknown>, attrName)
    : { ...currentNode.attrs, [attrName]: resolvedNext };
};

const applyAttrUpdate = <A extends string, V>(
  tr: Transaction,
  pos: number,
  attrName: A,
  next: V | ((prev: V | undefined) => V | undefined)
): boolean => {
  const currentNode = tr.doc.nodeAt(pos);
  if (!currentNode) {
    return false;
  }
  const nextAttrs = resolveNodeAttr(currentNode, attrName, next);
  if (!nextAttrs) {
    return false;
  }
  tr.setNodeMarkup(pos, undefined, nextAttrs);
  return true;
};

export const updateNodesAttr = <A extends string = string, V = unknown>(
  tr: Transaction,
  targets: readonly NodeWithPos[],
  attrName: A,
  next: V | ((prev: V | undefined) => V | undefined)
): boolean => {
  if (!targets.length) {
    return false;
  }

  let changed = false;
  for (const { pos } of targets) {
    if (applyAttrUpdate(tr, pos, attrName, next)) {
      changed = true;
    }
  }
  return changed;
};

/**
 * Selects the entire content of the current block node if the selection is empty.
 * If the selection is not empty, it does nothing.
 * @param {Editor} editor The Tiptap editor instance
 */
const findNearestBlock = (
  $pos: ReturnType<PMNode["resolve"]>
): { node: PMNode; pos: number } | null => {
  for (let { depth } = $pos; depth >= 0; depth -= 1) {
    const node = $pos.node(depth);
    if (node.isBlock && node.textContent.trim()) {
      return { node, pos: $pos.start(depth) };
    }
  }
  return null;
};

const applyBlockSelection = (
  editor: Editor,
  blockNode: PMNode,
  blockPos: number
) => {
  const { selection, doc } = editor.state;
  const from = blockPos;
  const to = blockPos + blockNode.nodeSize - 2;

  if (from >= to) {
    return;
  }

  const $from = doc.resolve(from);
  const $to = doc.resolve(to);
  const newSelection = TextSelection.between($from, $to, 1);

  if (newSelection && !selection.eq(newSelection)) {
    editor.view.dispatch(editor.state.tr.setSelection(newSelection));
  }
};

export const selectCurrentBlockContent = (editor: Editor) => {
  const { selection } = editor.state;

  if (!selection.empty) {
    return;
  }

  const block = findNearestBlock(selection.$from);
  if (block && block.pos >= 0) {
    applyBlockSelection(editor, block.node, block.pos);
  }
};

/**
 * Retrieves all nodes of specified types from the current selection.
 * @param {Selection} selection The current editor selection
 * @param {string[]} allowedNodeTypes An array of node type names to look for (e.g., ["image", "table"])
 * @returns {NodeWithPos[]} An array of objects containing the node and its position
 */
const getNodesFromCellSelection = (
  selection: CellSelection,
  allowed: Set<string>
): NodeWithPos[] => {
  const results: NodeWithPos[] = [];
  selection.forEachCell((node: PMNode, pos: number) => {
    if (allowed.has(node.type.name)) {
      results.push({ node, pos });
    }
  });
  return results;
};

const getNodesFromNodeSelection = (
  selection: NodeSelection,
  allowed: Set<string>
): NodeWithPos[] => {
  const { node, from: pos } = selection;
  if (node && allowed.has(node.type.name)) {
    return [{ node, pos }];
  }
  return [];
};

const getNodesFromGenericSelection = (
  selection: Selection,
  allowed: Set<string>
): NodeWithPos[] => {
  const { $anchor } = selection;
  const cell = cellAround($anchor);

  if (cell) {
    const cellNode = selection.$anchor.doc.nodeAt(cell.pos);
    if (cellNode && allowed.has(cellNode.type.name)) {
      return [{ node: cellNode, pos: cell.pos }];
    }
  }

  const parentNode = findParentNodeClosestToPos($anchor, (node) =>
    allowed.has(node.type.name)
  );
  return parentNode ? [{ node: parentNode.node, pos: parentNode.pos }] : [];
};

export const getSelectedNodesOfType = (
  selection: Selection,
  allowedNodeTypes: string[]
): NodeWithPos[] => {
  const allowed = new Set(allowedNodeTypes);

  if (selection instanceof CellSelection) {
    return getNodesFromCellSelection(selection, allowed);
  }

  if (selection instanceof NodeSelection) {
    return getNodesFromNodeSelection(selection, allowed);
  }

  return getNodesFromGenericSelection(selection, allowed);
};
