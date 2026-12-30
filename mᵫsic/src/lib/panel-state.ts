export type PanelView = "song" | "queue" | "closed";

export function toggleQueueView(view: PanelView): PanelView {
  return view === "queue" ? "song" : "queue";
}

export function panelIconAction(view: PanelView): PanelView {
  switch (view) {
    case "song": return "closed";
    case "queue": return "song";
    case "closed": return "closed";
  }
}
