import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

export function Dialog({
  label,
  close,
  children,
  variant = "",
}: {
  label: string;
  close: () => void;
  children: ReactNode;
  variant?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      d.close();
      document.body.style.overflow = old;
    };
  }, []);
  return (
    <dialog
      aria-label={label}
      ref={ref}
      className={variant}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && variant !== "player") close();
      }}
    >
      <div className="dialog-inner">
        {variant !== "player" && (
          <button className="round close" aria-label="Close" onClick={close}>
            <X />
          </button>
        )}
        {children}
      </div>
    </dialog>
  );
}
