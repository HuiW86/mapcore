/** Generic panel visibility state */
export interface PanelState {
  visible: boolean;
  position?: { x: number; y: number };
}

/** Toolbar item descriptor */
export interface ToolbarItem {
  id: string;
  label: string;
  icon?: string;
  active?: boolean;
  disabled?: boolean;
}

/** Toast notification level */
export type ToastLevel = "info" | "success" | "warning" | "error";

/** Toast notification */
export interface Toast {
  id: string;
  level: ToastLevel;
  message: string;
  duration?: number;
}
