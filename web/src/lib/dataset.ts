import source from "../data/events.json";

/**
 * 统一事件节点：时间线、区间、点事件都是同一种记录。
 * 有子事件或带结束日期的事件占一条轴线，其余作为父轴上的标签。
 */
export interface EventNode {
  /** 稳定 id，多父引用与跨轴归属都靠它 */
  id: string;
  /** 标题 */
  title: string;
  /**
   * 起始日期，可写 YYYY、YYYY-MM 或 YYYY-MM-DD；粒度决定展示精度。
   * 容器事件可以缺省，范围由子事件推导。
   */
  start?: string;
  /** 结束日期；带结束日期的事件即使没有子事件也占一条轴线 */
  end?: string;
  /**
   * 语义层级：1 主脉、2 通史、3 细节。
   * 只影响点事件标签的字号与遮挡优先级，缺省为 2。
   */
  lvl?: 1 | 2 | 3;
  /** 分类标签 */
  tag?: string;
  /** 描述 */
  desc?: string;
  /**
   * 父事件 id。第一项是主父级，决定轴线位置与配色；
   * 其余是额外父级，只增加归属边。缺省或为空表示根事件。
   */
  parents?: string[];
}

export interface EventGraph {
  name: string;
  events: EventNode[];
}

/** 可视化用的一条轴线：由占轴的事件节点派生，不单独存储 */
export interface Axis {
  id: string;
  label: string;
  /** 主父级链上的层级，根事件为 0 */
  depth: number;
  /** 全部父级，主父级在前 */
  parents: string[];
  /** 全部子事件 */
  children: string[];
  /** 是否有占轴的子事件：父轴与叶子轴的线宽据此区分 */
  isParent: boolean;
  /** 语义层级：分支圆点与标签圆点共用同一档尺寸 */
  lvl: 1 | 2 | 3;
  start?: string;
  end?: string;
  tag?: string;
  desc?: string;
}

const graph = source as EventGraph;

const nodes = new Map<string, EventNode>();
const declaredParents = new Map<string, string[]>();
const order: string[] = [];

for (const node of graph.events) {
  if (nodes.has(node.id)) {
    console.warn(`[TimeLines] 事件 id 重复，忽略后一个：${node.id}`);
    continue;
  }
  declaredParents.set(node.id, node.parents ?? []);
  nodes.set(node.id, { ...node, parents: [] });
  order.push(node.id);
}

/** 从 start 沿已接受的父边向上，能否走到 target */
function reaches(start: string, target: string): boolean {
  const stack = [start];
  const seen = new Set<string>();
  while (stack.length > 0) {
    const id = stack.pop()!;
    if (id === target) return true;
    if (seen.has(id)) continue;
    seen.add(id);
    stack.push(...(nodes.get(id)?.parents ?? []));
  }
  return false;
}

// 逐条接受父边：未知 id、自身、重复项与会成环的边直接丢掉。
// 先到先得，因此主父级总排在声明顺序的第一条有效父级上。
for (const id of order) {
  const accepted = nodes.get(id)!.parents!;
  for (const parentId of declaredParents.get(id) ?? []) {
    if (parentId === id || !nodes.has(parentId) || accepted.includes(parentId)) {
      continue;
    }
    if (reaches(parentId, id)) continue;
    accepted.push(parentId);
  }
}

const childrenOf = new Map<string, string[]>(order.map((id) => [id, []]));
const primaryChildrenOf = new Map<string, string[]>(
  order.map((id) => [id, []]),
);

for (const id of order) {
  const parents = nodes.get(id)!.parents ?? [];
  for (const parent of parents) childrenOf.get(parent)!.push(id);
  if (parents[0]) primaryChildrenOf.get(parents[0])!.push(id);
}

const roots = order.filter((id) => (nodes.get(id)!.parents ?? []).length === 0);
const depthOf = new Map<string, number>();
const preorder: string[] = [];
const visited = new Set<string>();

/** 沿主父级先序遍历：父事件总排在子事件之前，轴线可以一趟算出坐标 */
function visit(id: string, depth: number) {
  if (visited.has(id)) return;
  visited.add(id);
  depthOf.set(id, depth);
  preorder.push(id);
  for (const child of primaryChildrenOf.get(id)!) visit(child, depth + 1);
}

for (const root of roots) visit(root, 0);
// 兜底：父级全被剔除的孤立节点也当成根渲染
for (const id of order) visit(id, 0);

/** 占一条轴线：根事件、有子事件、或带结束日期的区间事件 */
const isAxisNode = (id: string): boolean => {
  const node = nodes.get(id)!;
  return (
    (node.parents ?? []).length === 0 ||
    childrenOf.get(id)!.length > 0 ||
    Boolean(node.end)
  );
};

export const AXES: Axis[] = preorder.filter(isAxisNode).map((id) => {
  const node = nodes.get(id)!;
  const children = childrenOf.get(id)!;
  return {
    id,
    label: node.title,
    depth: depthOf.get(id) ?? 0,
    parents: [...(node.parents ?? [])],
    children: [...children],
    isParent: children.some((child) => isAxisNode(child)),
    lvl: node.lvl ?? 2,
    start: node.start,
    end: node.end,
    tag: node.tag,
    desc: node.desc,
  };
});

export const AXIS_IDS: string[] = AXES.map((axis) => axis.id);

/** 能直接显示为标签的点事件：没有子事件、没有结束日期、也不是根 */
export const POINT_EVENTS: EventNode[] = order
  .filter((id) => !isAxisNode(id))
  .map((id) => nodes.get(id)!);

export const EVENT_BY_ID = nodes;

const axisById = new Map(AXES.map((axis) => [axis.id, axis]));

export const axisOf = (id: string): Axis | undefined => axisById.get(id);

export const axisLabel = (id: string): string => axisOf(id)?.label ?? id;

/** 主父级：父级列表第一项；根事件没有主父级 */
export const axisParent = (id: string): string | null =>
  axisOf(id)?.parents[0] ?? null;

export const axisParents = (id: string): string[] =>
  axisOf(id)?.parents ?? [];

/** 沿主父级链走到顶，用来确定配色分组 */
export const axisRoot = (id: string): string => {
  let current = id;
  const seen = new Set<string>();
  while (!seen.has(current)) {
    seen.add(current);
    const parent = axisParent(current);
    if (parent === null) break;
    current = parent;
  }
  return current;
};

/** 主题里可用的轴线配色数量，超出后循环取用 */
const AXIS_COLORS = 4;

/** 轴线配色：主父级链上的根事件决定颜色，额外父级不改变配色 */
export const axisColor = (id: string): string => {
  const index = Math.max(0, roots.indexOf(axisRoot(id)));
  return `var(--lane-${(index % AXIS_COLORS) + 1})`;
};

export const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));
