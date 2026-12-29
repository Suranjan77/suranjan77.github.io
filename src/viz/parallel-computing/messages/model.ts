export type MessageAction = "send" | "receive";

export function rendezvous(actions: readonly (MessageAction | null)[]) {
  const partners = new Map<number, number>();
  actions.forEach((action, index) => {
    const next = (index + 1) % actions.length;
    if (action === "send" && actions[next] === "receive") partners.set(index, next);
  });
  return partners;
}
