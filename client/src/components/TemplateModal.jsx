import { useCallback, useEffect, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Undo2, Redo2, Maximize, Minimize, ArrowDown, ArrowUp, ArrowLeft, ArrowRight, Check, Eye, EyeOff, ImagePlus, LayoutTemplate, LoaderCircle, Minus, Plus, QrCode, RotateCcw, Type, Upload } from 'lucide-react';
import { api, fetchBlobUrl } from '../api.js';
import Modal from './Modal.jsx';
import { useFeedback } from './UI.jsx';

const NAME_COLOR_PALETTE = [
  '#3b291e', '#1f2937', '#000000', '#ffffff', '#7f1d1d',
  '#c2410c', '#a16207', '#166534', '#0f766e', '#1d4ed8',
  '#6d28d9', '#be185d',
];

function NudgeControls({ label, onMove }) {
  const directions = [
    ['left', ArrowLeft, -1, 0], ['up', ArrowUp, 0, -1],
    ['down', ArrowDown, 0, 1], ['right', ArrowRight, 1, 0],
  ];
  return (
    <div className="grid grid-cols-4 gap-2">
      {directions.map(([direction, Icon, dx, dy]) => (
        <button type="button" key={direction} className="btn btn-secondary min-h-11"
          aria-label={`Move ${label} ${direction}`}
          onClick={e => onMove(dx * (e.shiftKey ? 10 : 1), dy * (e.shiftKey ? 10 : 1))}>
          <Icon size={17} />
        </button>
      ))}
    </div>
  );
}

function fontVariantLabel(variant) {
  const italic = variant.endsWith('italic');
  const weight = variant === 'regular' || variant === 'italic'
    ? 400
    : Number(variant.replace('italic', '')) || 400;
  const weightName = ({
    100: 'Thin',
    200: 'ExtraLight',
    300: 'Light',
    400: 'Regular',
    500: 'Medium',
    600: 'SemiBold',
    700: 'Bold',
    800: 'ExtraBold',
    900: 'Black',
  })[weight] || `Weight ${weight}`;
  return `${weightName}${italic ? ' Italic' : ''}`;
}

function fontCssUrl(family, variant) {
  const italic = variant.endsWith('italic');
  const weight = variant === 'regular' || variant === 'italic'
    ? 400
    : Number(variant.replace('italic', '')) || 400;
  const query = new URLSearchParams({ family: `${family}:ital,wght@${italic ? 1 : 0},${weight}`, display: 'swap' });
  return `https://fonts.googleapis.com/css2?${query.toString()}`;
}

function useLayoutHistory(initial) {
  const [history, setHistory] = useState({ current: initial, past: [], future: [] });
  const setForm = useCallback((update, gesture) => {
    setHistory(prev => {
      const current = update(prev.current);
      if (Object.keys(current).every(key => current[key] === prev.current[key])) return prev;
      const continuing = gesture && gesture === prev.gesture;
      const past = continuing ? prev.past : [...prev.past.slice(-49), prev.current];
      return { current, past, future: [], gesture };
    });
  }, []);
  function initialize(update) {
    setHistory(prev => ({ current: update(prev.current), past: [], future: [] }));
  }
  function step(back) {
    const from = back ? 'past' : 'future';
    const to = back ? 'future' : 'past';
    if (!history[from].length) return;
    const current = history[from].at(-1);
    setHistory({ current, [from]: history[from].slice(0,-1), [to]: [...history[to], history.current] });
    return current;
  }
  return { form: history.current, setForm, initialize, step, canUndo: !!history.past.length, canRedo: !!history.future.length };
}

function Coordinate({ axis, value, onMove }) {
  const [draft, setDraft] = useState(null);
  return (
    <label className="flex min-w-0 items-center rounded-xl border border-mist-300 pl-3 text-xs font-semibold text-steel focus-within:border-teal">
      {axis}
      <input type="number" step="any" aria-label={axis + ' position'} className="min-h-11 w-full rounded-xl bg-transparent px-2 text-base text-ink outline-none"
        value={draft ?? Math.round(value)} onChange={e => setDraft(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); } }}
        onBlur={() => {
          if (draft !== null && draft !== '') onMove(Number(draft) - value);
          setDraft(null);
        }} />
    </label>
  );
}

export default function TemplateModal({ event, onClose, onSave, onReset }) {
  const { ask } = useFeedback();
  const [layer, setLayer] = useState('name');
  const [guides, setGuides] = useState(true);
  const fileInput = useRef(null);
  const defaults = {
    name_x: event?.card_name_x ?? 623,
    name_y: event?.card_name_y ?? 508,
    name_width: event?.card_name_width ?? 600,
    name_font_size: event?.card_name_font_size ?? 48,
    name_font_family: event?.card_name_font_family ?? '',
    name_font_variant: event?.card_name_font_variant ?? '',
    name_color: event?.card_name_color ?? '#3b291e',
    qr_x: event?.card_qr_x ?? 549,
    qr_y: event?.card_qr_y ?? 1250,
    qr_size: event?.card_qr_size ?? 165,
  };
  const { form, setForm, initialize, step, canUndo, canRedo } = useLayoutHistory(defaults);
  const [sample, setSample] = useState('Guest Name');
  const [expanded, setExpanded] = useState(false);
  const [alignment, setAlignment] = useState(null);
  const [colorHexInput, setColorHexInput] = useState(defaults.name_color);
  const [file, setFile] = useState(null);
  const [templateUrl, setTemplateUrl] = useState('');
  const [uploadPreviewUrl, setUploadPreviewUrl] = useState('');
  const [loadingTemplate, setLoadingTemplate] = useState(Boolean(event?.card_template_path));
  const [previewLoaded, setPreviewLoaded] = useState(false);
  const [previewSize, setPreviewSize] = useState({ width: 0, height: 0, naturalWidth: 0, naturalHeight: 0 });
  const [zoom, setZoom] = useState(1);
  const [fontOptions, setFontOptions] = useState([]);
  const [loadingFonts, setLoadingFonts] = useState(true);
  const [fontError, setFontError] = useState('');
  const [fontSearch, setFontSearch] = useState(defaults.name_font_family);
  const [fontMenuOpen, setFontMenuOpen] = useState(false);
  const [activeFontIndex, setActiveFontIndex] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const imageRef = useRef(null);
  const previewViewportRef = useRef(null);
  const dragRef = useRef(null);
  const hasLayout = event?.card_name_x != null;
  const selectedFont = fontOptions.find((font) => font.family === form.name_font_family);
  const matchingFonts = fontOptions
    .filter((font) => font.family.toLowerCase().includes(fontSearch.trim().toLowerCase()))
    .slice(0, 100);
  const previewFontFamily = form.name_font_family || 'Cormorant Garamond';
  const previewFontVariant = form.name_font_variant || '600italic';
  const previewFontItalic = previewFontVariant.endsWith('italic');
  const previewFontWeight = previewFontVariant === 'regular' || previewFontVariant === 'italic'
    ? 400
    : Number(previewFontVariant.replace('italic', '')) || 400;

  useEffect(() => {
    let active = true;
    api.get('/admin/fonts', 'admin')
      .then((fonts) => { if (active) setFontOptions(fonts); })
      .catch((err) => { if (active) setFontError(err.message); })
      .finally(() => { if (active) setLoadingFonts(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = fontCssUrl(previewFontFamily, previewFontVariant);
    document.head.appendChild(link);
    return () => link.remove();
  }, [previewFontFamily, previewFontVariant]);

  useEffect(() => {
    if (!event.card_template_path) {
      setLoadingTemplate(false);
      return undefined;
    }
    let active = true;
    let objectUrl;
    setLoadingTemplate(true);
    fetchBlobUrl(`/admin/events/${event.id}/card-template`)
      .then((url) => {
        if (active) {
          objectUrl = url;
          setTemplateUrl(url);
        } else {
          URL.revokeObjectURL(url);
        }
      })
      .catch((err) => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoadingTemplate(false); });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [event.id, event.card_template_path]);

  useEffect(() => {
    if (!file) return undefined;
    const url = URL.createObjectURL(file);
    setUploadPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    const image = imageRef.current;
    const viewport = previewViewportRef.current;
    if (!image || !viewport) return undefined;
    const updateSize = () => {
      if (!image.naturalWidth || !image.naturalHeight) return;
      const maxWidth = Math.max(1, viewport.clientWidth - 32);
      const maxHeight = Math.max(1, viewport.clientHeight - 32);
      const fit = Math.min(maxWidth / image.naturalWidth, maxHeight / image.naturalHeight, 1);
      setPreviewSize({
        width: image.naturalWidth * fit,
        height: image.naturalHeight * fit,
        naturalWidth: image.naturalWidth,
        naturalHeight: image.naturalHeight,
      });
    };
    const observer = new ResizeObserver(updateSize);
    observer.observe(viewport);
    window.addEventListener('resize', updateSize);
    updateSize();
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updateSize);
    };
  }, [templateUrl, uploadPreviewUrl, previewLoaded]);

  useEffect(() => {
    if (!previewSize.naturalWidth) return;
    if (hasLayout && !file) return;
    const { naturalWidth: w, naturalHeight: h } = previewSize;
    if (hasLayout && defaults.name_x + defaults.name_width / 2 <= w && defaults.name_y <= h &&
        defaults.qr_x + defaults.qr_size <= w && defaults.qr_y + defaults.qr_size <= h) return;
    if (!hasLayout && w === 1191 && h === 1677) {
      initialize(current => ({ ...current, name_x: 623, name_y: 508, name_width: 600, name_font_size: 48,
        qr_x: 549, qr_y: 1250, qr_size: 165 }));
      return;
    }
    initialize((current) => ({
      ...current,
      name_x: w * 0.5,
      name_y: h * 0.28,
      name_width: w * 0.55,
      name_font_size: Math.min(160, Math.max(8, Math.round(w * 0.045))),
      qr_x: w * 0.425,
      qr_y: h * 0.72,
      qr_size: w * 0.15,
    }));
  }, [previewSize.naturalWidth, previewSize.naturalHeight, hasLayout]);

  useEffect(() => {
    if (fontMenuOpen) {
      document.getElementById(`guest-name-font-option-${activeFontIndex}`)?.scrollIntoView({ block: 'nearest' });
    }
  }, [fontMenuOpen, activeFontIndex]);

  const startDrag = (type) => (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    setLayer(type.endsWith('qr') ? 'qr' : 'name');
    e.currentTarget.focus({ preventScroll: true });
    dragRef.current = { type, startX: e.clientX, startY: e.clientY, initial: form };
  };

  const moveOverlay = (type, dx, dy) => {
    setForm((current) => {
      if (type === 'name') {
        return {
          ...current,
          name_x: Math.max(current.name_width / 2, Math.min(previewSize.naturalWidth - current.name_width / 2, current.name_x + dx)),
          name_y: Math.max(current.name_font_size, Math.min(previewSize.naturalHeight, current.name_y + dy)),
        };
      }
      return {
        ...current,
        qr_x: Math.max(0, Math.min(previewSize.naturalWidth - current.qr_size, current.qr_x + dx)),
        qr_y: Math.max(0, Math.min(previewSize.naturalHeight - current.qr_size, current.qr_y + dy)),
      };
    });
  };

  const onOverlayKeyDown = (type) => (e) => {
    const directions = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    };
    const direction = directions[e.key];
    if (!direction) return;
    e.preventDefault();
    const step = e.shiftKey ? 10 : 1;
    moveOverlay(type, direction[0] * step, direction[1] * step);
  };

  useEffect(() => {
    const move = (e) => {
      const drag = dragRef.current;
      if (!drag || !previewSize.naturalWidth || !previewSize.naturalHeight) return;
      const rect = imageRef.current?.getBoundingClientRect();
      if (!rect?.width || !rect?.height) return;
      const dx = (e.clientX - drag.startX) * previewSize.naturalWidth / rect.width;
      const dy = (e.clientY - drag.startY) * previewSize.naturalHeight / rect.height;
      const { initial, type } = drag;
      if (type === 'name' || type === 'qr') {
        const name = type === 'name';
        const { naturalWidth: w, naturalHeight: h } = previewSize;
        const centerX = (w - (name ? 0 : initial.qr_size)) / 2;
        const centerY = h / 2 + (name ? initial.name_font_size * 0.75 : -initial.qr_size / 2);
        const x = initial[type + '_x'] + dx;
        const y = initial[type + '_y'] + dy;
        const snapX = Math.abs(x - centerX) * rect.width / w < 5;
        const snapY = Math.abs(y - centerY) * rect.height / h < 5;
        setAlignment({ x: snapX, y: snapY });
        const half = initial.name_width / 2;
        setForm(current => ({
          ...current,
          [type + '_x']: Math.max(name ? half : 0, Math.min(w - (name ? half : initial.qr_size), snapX ? centerX : x)),
          [type + '_y']: Math.max(name ? initial.name_font_size : 0, Math.min(h - (name ? 0 : initial.qr_size), snapY ? centerY : y)),
        }), drag);
        return;
      }
      setForm((current) => {
        if (type === 'resize-qr') {
          const delta = Math.abs(dx) >= Math.abs(dy) ? dx : dy;
          const size = Math.max(36, Math.min(
            Math.min(previewSize.naturalWidth - initial.qr_x, previewSize.naturalHeight - initial.qr_y),
            initial.qr_size + delta,
          ));
          return { ...current, qr_size: size };
        }
        const maxWidth = 2 * Math.min(initial.name_x, previewSize.naturalWidth - initial.name_x);
        const width = Math.min(maxWidth, Math.max(60, initial.name_width + dx * 2));
        return {
          ...current,
          name_width: width,
          name_font_size: Math.max(12, Math.min(160, initial.name_font_size * width / initial.name_width)),
        };
      }, drag);
    };
    const end = () => { dragRef.current = null; setAlignment(null); };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
    };
  }, [previewSize.naturalWidth, previewSize.naturalHeight]);

  const reset = async () => {
    if (!(await ask('Remove the custom invitation and restore the default card?', 'Reset template'))) return;
    setBusy(true);
    setError('');
    try {
      await onReset();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!previewLoaded || busy) return;
    if (!/^#?[0-9a-f]{6}$/i.test(colorHexInput) || form.name_font_size < 8 || form.name_font_size > 160) {
      setGuides(true);
      setLayer('name');
      setError('Check the guest name color and font size before saving.');
      return;
    }
    setBusy(true); setError('');
    try {
      const fd = new FormData();
      if (file) fd.append('image', file);
      Object.entries(form).forEach(([k, v]) => fd.append(k, String(v)));
      await onSave(fd);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  const source = uploadPreviewUrl || templateUrl;
  function selectFile(next) {
    if (!next) return;
    if (!/\.(jpe?g|png)$/i.test(next.name) || next.size > 5 * 1024 * 1024) {
      setError('Choose a JPG or PNG up to 5 MB.');
      return;
    }
    setError('');
    setZoom(1);
    setGuides(true);
    setPreviewLoaded(false);
    setFile(next);
  }

  const dirty = !!file || canUndo;
  useEffect(() => {
    if (!dirty) return;
    function warn(e) { e.preventDefault(); e.returnValue = ''; }
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  async function closeEditor() {
    if (!dirty || await ask('Discard your unsaved template changes?', 'Discard')) onClose();
  }

  function restore(back) {
    const layout = step(back);
    if (!layout) return;
    setFontSearch(layout.name_font_family);
    setColorHexInput(layout.name_color);
    setError('');
  }

  const chooseImage = () => fileInput.current.click();
  return (
    <Modal title="Card template" icon={LayoutTemplate} subtitle={event.name} editor
      expanded={expanded} onClose={busy ? null : closeEditor}
      actions={<>
        <button type="button" className="tool hidden md:grid" aria-label={expanded ? 'Exit full screen' : 'Full screen'} onClick={() => setExpanded(!expanded)}>
          {expanded ? <Minimize size={18} /> : <Maximize size={18} />}
        </button>
        {source && (
        <button type="button" className="btn btn-secondary" disabled={busy} aria-label="Replace image" onClick={chooseImage}>
          <ImagePlus size={17} /><span className="hidden sm:inline">Replace image</span>
        </button>
      )}</>}>
      <form noValidate onSubmit={submit} className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <input ref={fileInput} type="file" hidden accept=".jpg,.jpeg,.png,image/jpeg,image/png"
          onChange={e => { selectFile(e.target.files[0]); e.target.value = ''; }} />
        <div data-preview={!guides} className={source ? 'editor-workspace' : 'flex min-h-0 flex-1'}>
          <section className="editor-stage">
            {previewLoaded && (
              <div className="editor-tools flex items-center justify-between gap-2 border-b border-mist bg-white/80 px-3 py-1 sm:px-5 sm:py-2">
                <div className="flex">
                  <button type="button" aria-label="Undo" title="Undo" className="tool" disabled={!canUndo} onClick={() => restore(true)}><Undo2 size={17} /></button>
                  <button type="button" aria-label="Redo" title="Redo" className="tool" disabled={!canRedo} onClick={() => restore(false)}><Redo2 size={17} /></button>
                </div>
                <div className="flex items-center rounded-xl border border-mist bg-white text-sm shadow-sm">
                  <button type="button" className="tool" aria-label="Zoom out" disabled={zoom <= 0.5} onClick={() => setZoom(zoom - 0.25)}><Minus size={16} /></button>
                  <button type="button" className="min-h-9 w-14 font-semibold tabular-nums hover:text-teal" aria-label="Fit image" title="Fit image" onClick={() => setZoom(1)}>{zoom * 100}%</button>
                  <button type="button" className="tool" aria-label="Zoom in" disabled={zoom >= 3} onClick={() => setZoom(zoom + 0.25)}><Plus size={16} /></button>
                </div>
                <button type="button" className="flex min-h-10 items-center gap-2 rounded-xl px-2 text-sm font-semibold text-teal-dark hover:bg-teal-light"
                  aria-pressed={!guides} onClick={() => { setZoom(1); setGuides(!guides); }}>
                  {guides ? <Eye size={17} /> : <EyeOff size={17} />}{guides ? 'Preview' : 'Edit'}
                </button>
              </div>
            )}
            <div ref={previewViewportRef} className="flex min-h-0 flex-1 overflow-auto overscroll-contain p-4">
              {source ? (
                <div
                  data-guides={guides}
                  data-layer={layer}
                  className="relative m-auto shrink-0 bg-white shadow-xl ring-1 ring-ink/10"
                  style={{ width: `${previewSize.width * zoom}px`, height: `${previewSize.height * zoom}px` }}
                >
                  <img
                    ref={imageRef}
                    src={uploadPreviewUrl || templateUrl}
                    alt="Card template preview"
                    className="pointer-events-none absolute left-0 top-0 block max-w-none select-none"
                    style={{ width: `${previewSize.width * zoom}px`, height: `${previewSize.height * zoom}px` }}
                    draggable="false"
                    onLoad={() => setPreviewLoaded(true)}
                    onError={() => { setPreviewLoaded(false); setError('Could not open this image. Choose another JPG or PNG.'); }}
                  />
                  {alignment?.x && <div className="pointer-events-none absolute inset-y-0 left-1/2 z-10 border-l border-pink-500" />}
                  {alignment?.y && <div className="pointer-events-none absolute inset-x-0 top-1/2 z-10 border-t border-pink-500" />}
                  {previewLoaded && previewSize.width > 0 && (
                    <>
                      <div
                        role="group"
                        tabIndex={guides ? 0 : -1}
                        aria-label="Guest name position. Use arrow keys to move one image pixel, or Shift plus an arrow to move ten pixels. Drag to position; drag the corner to resize."
                        onKeyDown={onOverlayKeyDown('name')}
                        onFocus={() => setLayer('name')}
                        onPointerDown={startDrag('name')}
                        className="absolute flex cursor-move select-none touch-none items-center justify-center name-guide"
                        style={{
                          left: `${form.name_x * previewSize.width * zoom / previewSize.naturalWidth}px`,
                          top: `${form.name_y * previewSize.height * zoom / previewSize.naturalHeight}px`,
                          width: `${form.name_width * previewSize.width * zoom / previewSize.naturalWidth}px`,
                          height: `${form.name_font_size * 1.5 * previewSize.height * zoom / previewSize.naturalHeight}px`,
                          transform: 'translate(-50%, -100%)',
                          fontSize: `${form.name_font_size * previewSize.height * zoom / previewSize.naturalHeight}px`,
                          lineHeight: 1,
                        }}
                      >
                        <span
                          className="pointer-events-none overflow-hidden text-ellipsis whitespace-nowrap px-1"
                          style={{ color: form.name_color, fontFamily: `"${previewFontFamily}"`, fontStyle: previewFontItalic ? 'italic' : 'normal', fontWeight: previewFontWeight }}
                        >
                          {sample || 'Guest Name'}
                        </span>
                        <button
                          type="button"
                          aria-label="Resize guest name"
                          onPointerDown={startDrag('resize-name')}
                          className="absolute -bottom-2 -right-2 h-4 w-4 cursor-nwse-resize rounded-full border-2 border-white bg-teal shadow"
                        />
                      </div>
                      <div
                        role="group"
                        tabIndex={guides ? 0 : -1}
                        aria-label="QR code position. Use arrow keys to move one image pixel, or Shift plus an arrow to move ten pixels. Drag to position; drag the corner to resize."
                        onKeyDown={onOverlayKeyDown('qr')}
                        onFocus={() => setLayer('qr')}
                        onPointerDown={startDrag('qr')}
                        className="absolute cursor-move touch-none bg-white qr-guide"
                        style={{
                          left: `${form.qr_x * previewSize.width * zoom / previewSize.naturalWidth}px`,
                          top: `${form.qr_y * previewSize.height * zoom / previewSize.naturalHeight}px`,
                          width: `${form.qr_size * previewSize.width * zoom / previewSize.naturalWidth}px`,
                          height: `${form.qr_size * previewSize.height * zoom / previewSize.naturalHeight}px`,
                        }}
                      >
                        <QRCodeSVG value="GUEST-QR" className="pointer-events-none h-full w-full p-[8%]" />
                        <button
                          type="button"
                          aria-label="Resize QR code"
                          onPointerDown={startDrag('resize-qr')}
                          className="absolute -bottom-2 -right-2 h-4 w-4 cursor-nwse-resize rounded-full border-2 border-white bg-violet-600 shadow"
                        />
                      </div>
                    </>
                  )}
                </div>
              ) : loadingTemplate ? (
                <p role="status" className="m-auto flex items-center gap-2 text-sm text-steel"><LoaderCircle className="animate-spin" />Loading template…</p>
              ) : (
                <button type="button" onClick={chooseImage}
                  onDragOver={e => e.preventDefault()}
                  onDrop={e => { e.preventDefault(); selectFile(e.dataTransfer.files[0]); }}
                  className="group m-auto flex w-full max-w-lg shrink-0 flex-col items-center rounded-3xl border-2 border-dashed border-teal/40 bg-white/90 px-5 py-10 text-center shadow-sm transition hover:border-teal sm:py-16">
                  <span className="relative mb-6 grid size-20 place-items-center rounded-2xl border border-teal/20 bg-teal-light text-teal shadow-sm transition-transform group-hover:-translate-y-1">
                    <ImagePlus size={36} strokeWidth={1.6} />
                  </span>
                  <span className="text-xl font-bold tracking-tight">Add your invitation design</span>
                  <span className="mt-2 max-w-xs text-sm leading-relaxed text-steel">Upload a blank invitation, then position the guest name and QR code on the card.</span>
                  <span className="btn btn-primary mb-3 mt-6 min-h-11"><Upload size={17} />Choose image</span>
                  <span className="text-xs text-steel">JPG or PNG · Up to 5 MB</span>
                </button>
              )}
            </div>
            {previewLoaded && <p className="hidden px-4 pb-4 text-center text-xs font-medium text-steel md:block">
              {guides ? 'Drag to move. Pull a corner to resize.' : 'Sample preview. Each guest receives a unique QR code.'}
            </p>}
          </section>
          {source && (
            <aside className="flex min-h-0 min-w-0 flex-col border-t border-mist bg-white md:border-l md:border-t-0">
              <div className="editor-layers mx-4 my-3 grid grid-cols-2 rounded-xl bg-mist-100 p-1 md:mx-5 md:my-4">
                {[['name', 'Guest name', Type], ['qr', 'QR code', QrCode]].map(([key, label, Icon]) => (
                  <button type="button" key={key} aria-pressed={layer === key}
                    onClick={() => { setLayer(key); setGuides(true); }}
                    className={`flex min-h-10 items-center justify-center gap-2 rounded-lg text-sm font-semibold ${layer === key ? 'bg-white text-teal-dark shadow-sm' : 'text-steel hover:text-ink'}`}>
                    <Icon size={17} />{label}
                  </button>
                ))}
              </div>
              <div key={layer} className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 pb-5 pt-1 md:px-5">
                {layer === 'name' ? (
                  <div className="grid grid-cols-[minmax(0,1fr)_6rem] gap-4">
                    <label className="col-span-full">
                      <span className="label">Sample name <span className="text-xs font-normal text-steel">Preview only</span></span>
                      <input className="input min-h-11" maxLength={100} value={sample} placeholder="Guest Name"
                        onChange={e => setSample(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') e.preventDefault(); }} />
                    </label>
                    <div className="relative col-span-full">
                      <label className="label" htmlFor="guest-name-font">Typeface</label>
                      <input
                        id="guest-name-font"
                        className="input min-h-11"
                        role="combobox"
                        aria-autocomplete="list"
                        aria-expanded={fontMenuOpen}
                        aria-controls="guest-name-font-options"
                        aria-activedescendant={fontMenuOpen && matchingFonts.length
                          ? `guest-name-font-option-${activeFontIndex}`
                          : undefined}
                        autoComplete="off"
                        placeholder={loadingFonts ? 'Loading Google Fonts…' : 'Cormorant Garamond'}
                        value={fontSearch}
                        disabled={loadingFonts}
                        onFocus={(e) => {
                          setFontMenuOpen(true);
                          e.currentTarget.select();
                        }}
                        onBlur={() => { setFontMenuOpen(false); setFontSearch(form.name_font_family); }}
                        onChange={(e) => {
                          setFontSearch(e.target.value);
                          setActiveFontIndex(0);
                          setFontMenuOpen(true);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Escape' && fontMenuOpen) {
                            e.preventDefault();
                            setFontSearch(form.name_font_family);
                            setFontMenuOpen(false);
                          } else if (e.key === 'ArrowDown' && matchingFonts.length) {
                            e.preventDefault();
                            setFontMenuOpen(true);
                            setActiveFontIndex((index) => Math.min(index + 1, matchingFonts.length - 1));
                          } else if (e.key === 'ArrowUp' && matchingFonts.length) {
                            e.preventDefault();
                            setActiveFontIndex((index) => Math.max(index - 1, 0));
                          } else if (e.key === 'Enter' && fontMenuOpen) {
                            e.preventDefault();
                            const font = matchingFonts[activeFontIndex];
                            if (font) {
                              const variant = font.variants.includes('600italic')
                                ? '600italic'
                                : font.variants.includes('regular')
                                  ? 'regular'
                                  : font.variants[0] || '';
                              setForm((current) => ({ ...current, name_font_family: font.family, name_font_variant: variant }));
                              setFontSearch(font.family);
                              setFontMenuOpen(false);
                            } else if (!fontSearch.trim()) {
                              setForm((current) => ({ ...current, name_font_family: '', name_font_variant: '' }));
                              setFontMenuOpen(false);
                            }
                          }
                        }}
                      />
                      {fontMenuOpen && (
                        <div
                          id="guest-name-font-options"
                          role="listbox"
                          aria-label="Google Fonts"
                          className="absolute z-20 mt-1 max-h-44 w-full overflow-y-auto rounded-xl border border-mist bg-white py-1 text-left shadow-lg"
                        >
                          <button
                            type="button"
                            role="option"
                            aria-selected={!form.name_font_family}
                            className={`block w-full px-3 py-2 text-left text-sm hover:bg-mist-100 ${!form.name_font_family ? 'bg-mist-100 font-semibold' : ''}`}
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => {
                              setForm((current) => ({ ...current, name_font_family: '', name_font_variant: '' }));
                              setFontSearch('');
                              setFontMenuOpen(false);
                            }}
                          >
                            Cormorant Garamond (default)
                          </button>
                          {matchingFonts.map((font, index) => (
                            <button
                              id={`guest-name-font-option-${index}`}
                              key={font.family}
                              type="button"
                              role="option"
                              aria-selected={form.name_font_family === font.family}
                              className={`block w-full px-3 py-2 text-left text-sm hover:bg-mist-100 ${activeFontIndex === index ? 'bg-mist-100' : ''}`}
                              onMouseDown={(e) => e.preventDefault()}
                              onClick={() => {
                                const variant = font.variants.includes('600italic')
                                  ? '600italic'
                                  : font.variants.includes('regular')
                                    ? 'regular'
                                    : font.variants[0] || '';
                                setForm((current) => ({ ...current, name_font_family: font.family, name_font_variant: variant }));
                                setFontSearch(font.family);
                                setFontMenuOpen(false);
                              }}
                            >
                              {font.family}
                            </button>
                          ))}
                          {!matchingFonts.length && (
                            <p className="px-3 py-2 text-sm text-steel">No fonts match “{fontSearch}”.</p>
                          )}
                          {matchingFonts.length === 100 && (
                            <p className="px-3 py-2 text-xs text-steel">Showing the first 100 matches. Type more to narrow the list.</p>
                          )}
                        </div>
                      )}
                      {!loadingFonts && !fontError && <p className="mt-1 text-xs text-steel">Search Google Fonts by name</p>}
                    </div>
                    <div>
                      <label className="label" htmlFor="guest-name-font-style">Style</label>
                      <select
                        id="guest-name-font-style"
                        className="input min-h-11"
                        value={form.name_font_variant}
                        disabled={!selectedFont}
                        onChange={(e) => setForm((current) => ({ ...current, name_font_variant: e.target.value }))}
                      >
                        {selectedFont?.variants.map((variant) => (
                          <option key={variant} value={variant}>{fontVariantLabel(variant)}</option>
                        ))}
                        {!selectedFont && <option value="">SemiBold Italic</option>}
                      </select>
                    </div>
                    <div>
                      <label className="label" htmlFor="guest-name-font-size">Size (px)</label>
                      <input
                        id="guest-name-font-size"
                        type="number"
                        min="8"
                        max="160"
                        step="any"
                        className="input min-h-11"
                        value={form.name_font_size || ''}
                        onChange={(e) => setForm((current) => ({ ...current, name_font_size: Number(e.target.value) }))}
                        required
                      />
                    </div>
                    <div className="col-span-full">
                      <label className="label" htmlFor="guest-name-color">Text color</label>
                      <div className="flex items-center gap-2">
                        <input
                          id="guest-name-color"
                          type="color"
                          className="h-11 w-16 cursor-pointer rounded-xl border border-mist-300 bg-white p-1"
                          value={form.name_color}
                          aria-label="Choose a custom guest name color"
                          onChange={(e) => {
                            setColorHexInput(e.target.value);
                            setForm((current) => ({ ...current, name_color: e.target.value }));
                          }}
                        />
                        <input
                          id="guest-name-color-hex"
                          type="text"
                          className="input min-h-11 font-mono uppercase"
                          value={colorHexInput}
                          aria-label="Guest name color hex code"
                          aria-describedby="guest-name-color-hex-help"
                          autoComplete="off"
                          spellCheck="false"
                          inputMode="text"
                          maxLength={7}
                          pattern="#?[0-9a-fA-F]{6}"
                          title="Enter a six-digit hex color, with or without the #"
                          required
                          onChange={(e) => {
                            const value = e.target.value;
                            setColorHexInput(value);
                            if (/^#?[0-9a-fA-F]{6}$/.test(value)) {
                              setForm((current) => ({
                                ...current,
                                name_color: value.startsWith("#") ? value : `#${value}`,
                              }));
                            }
                          }}
                          onBlur={() => {
                            if (/^#?[0-9a-fA-F]{6}$/.test(colorHexInput)) {
                              const color = colorHexInput.startsWith("#")
                                ? colorHexInput
                                : `#${colorHexInput}`;
                              setColorHexInput(color);
                              setForm((current) => ({ ...current, name_color: color }));
                            }
                          }}
                        />
                      </div>
                      <p id="guest-name-color-hex-help" className="sr-only">Enter a six-digit hex code, with or without #.</p>
                      <div className="mt-3 grid grid-cols-6 justify-items-center gap-2" role="group" aria-label="Guest name color palette">
                        {NAME_COLOR_PALETTE.map((color) => (
                          <button
                            key={color}
                            type="button"
                            aria-label={`Set guest name color to ${color}`}
                            aria-pressed={form.name_color.toLowerCase() === color}
                            title={color}
                            onClick={() => {
                              setColorHexInput(color);
                              setForm((current) => ({ ...current, name_color: color }));
                            }}
                            className={`size-8 rounded-full border border-mist-300 ${form.name_color.toLowerCase() === color ? 'ring-2 ring-teal ring-offset-2' : ''}`}
                            style={{ backgroundColor: color }}
                          />
                        ))}
                      </div>
                    </div>
                    {fontError && <p className="text-sm text-bad col-span-full">{fontError}. The existing default font can still be used.</p>}
                  </div>
                ) : (
                  <div className="space-y-4">
                    <label className="block">
                      <span className="label flex justify-between">QR size <span className="text-teal-dark">{Math.round(form.qr_size)} px</span></span>
                      <input className="w-full accent-teal" type="range" min="36" max={Math.min(previewSize.naturalWidth, previewSize.naturalHeight)}
                        value={form.qr_size} onChange={e => {
                          const size = Number(e.target.value);
                          setForm(current => ({ ...current, qr_size: size,
                            qr_x: Math.min(current.qr_x, previewSize.naturalWidth - size),
                            qr_y: Math.min(current.qr_y, previewSize.naturalHeight - size) }));
                        }} />
                    </label>
                    <p className="rounded-xl bg-mist-50 p-3 text-sm leading-relaxed text-steel">This is a sample QR code. Each guest’s card will have its own code.</p>
                  </div>
                )}
                {previewLoaded && (
                  <div className="border-t border-mist pt-4">
                    <p className="label">Position (px)</p>
                    <div className="mb-2 grid grid-cols-2 gap-2">
                      <Coordinate axis="X" value={form[layer + '_x']} onMove={x => moveOverlay(layer, x, 0)} />
                      <Coordinate axis="Y" value={form[layer + '_y']} onMove={y => moveOverlay(layer, 0, y)} />
                    </div>
                    <NudgeControls label={layer === 'name' ? 'name' : 'QR'} onMove={(dx, dy) => moveOverlay(layer, dx, dy)} />
                    <p className="mt-2 text-xs text-steel">Move 1 px at a time. Hold Shift to move 10 px.</p>
                  </div>
                )}
              </div>
            </aside>
          )}
        </div>
        {error && <p role="alert" className="bg-bad-light px-4 py-2 text-sm text-bad">{error}</p>}
        <div className="editor-footer flex shrink-0 items-center justify-end gap-2 border-t border-mist px-3 py-3 sm:px-6 sm:py-4">
          {event.card_template_path && (
            <button type="button" className="mr-auto flex min-h-11 items-center gap-1.5 rounded-xl px-1 text-sm font-semibold text-bad hover:bg-bad-light sm:px-3" disabled={busy} onClick={reset}>
              <RotateCcw size={16} />Reset<span className="hidden sm:inline">template</span>
            </button>
          )}
          <button type="button" className="btn btn-secondary min-h-11" onClick={closeEditor} disabled={busy}>Cancel</button>
          {source && <button className="btn btn-primary min-h-11" disabled={busy || !previewLoaded}>
            {busy ? <LoaderCircle className="animate-spin" size={17} /> : <Check size={17} />}
            {busy ? 'Saving…' : 'Save'}<span className="hidden sm:inline">template</span>
          </button>}
        </div>
      </form>
    </Modal>
  );
}
