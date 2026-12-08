import type { ReactNode } from "react";

interface DiscoveryPanelProps {
  id: string;
  /** The 3D object this panel describes. */
  focus: string;
  /** Section to show after closing a panel opened from a shared link. */
  home: string;
  children: ReactNode;
}

/** A panel beside the object it describes. Its title must use `${id}-title`. */
export function DiscoveryPanel({ id, focus, home, children }: DiscoveryPanelProps) {
  return (
    <dialog
      id={id}
      className="discovery"
      data-focus={focus}
      data-home={home}
      aria-labelledby={`${id}-title`}
    >
      <div className="panel">
        <form method="dialog" className="discovery-close">
          <button type="submit" className="pill">Close</button>
        </form>
        {children}
      </div>
    </dialog>
  );
}
