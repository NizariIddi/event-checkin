import { useId, useLayoutEffect, useRef } from "react";
import { X } from "lucide-react";

export default function Modal({ title, icon: Icon, subtitle, onClose, children, wide, editor, expanded, actions }) {
  const ref = useRef(null);
  const titleId = useId();

  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    dialog.querySelector("[data-initial-focus]")?.focus();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      data-expanded={expanded}
      aria-labelledby={titleId}
      className={`popup ${editor ? "popup-editor" : wide ? "sm:max-w-2xl" : "sm:max-w-md"}`}
      onCancel={e => { e.preventDefault(); onClose?.(); }}
      onPointerDown={e => {
        if (e.target !== e.currentTarget || editor) return;
        const bounds = e.currentTarget.getBoundingClientRect();
        if (e.clientX < bounds.left || e.clientX > bounds.right || e.clientY < bounds.top || e.clientY > bounds.bottom) onClose?.();
      }}
    >
      <div className="popup-heading flex shrink-0 items-center gap-3 border-b border-mist px-4 py-3 sm:px-6 sm:py-4">
        {Icon && <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-teal-light text-teal-dark"><Icon size={21} /></span>}
        <div className="min-w-0 flex-1">
          <h2 id={titleId} className="text-lg font-bold leading-tight tracking-tight sm:text-xl">{title}</h2>
          {subtitle && <p className="mt-0.5 truncate text-sm text-steel">{subtitle}</p>}
        </div>
        {actions}
        <button type="button" onClick={onClose} disabled={!onClose} aria-label="Close"
          className="grid size-10 shrink-0 place-items-center rounded-full bg-mist-50 text-steel transition-colors hover:bg-mist-100 hover:text-ink">
          <X size={20} />
        </button>
      </div>
      {editor ? children : <div className="popup-content">{children}</div>}
    </dialog>
  );
}
