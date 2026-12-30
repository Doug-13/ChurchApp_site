import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from "react";
import {
  mdiAlertCircleOutline, mdiCheckCircle, mdiClose, mdiImagePlusOutline, mdiInformationOutline, mdiMagnify, mdiTrashCanOutline,
} from "@mdi/js";
import { uploadImage } from "../lib/api";
import { matches } from "../lib/format";
import { COLORS, ROLE_META } from "../lib/meta";
import { tr } from "../lib/i18n";

export function Icon({ path, size = 20 }) {
  return (
    <svg className="icon" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d={path} fill="currentColor" />
    </svg>
  );
}

export function Button({ variant = "primary", size, icon, loading, children, className = "", ...props }) {
  return (
    <button type="button" className={`btn ${variant} ${size || ""} ${className}`} disabled={loading || props.disabled} {...props}
      {...(loading ? { disabled: true, "aria-busy": true } : {})}>
      {loading ? <span className="spinner" /> : icon && <Icon path={icon} size={18} />}
      {children}
    </button>
  );
}

export const IconButton = ({ icon, label, ...props }) => (
  <button type="button" className="icon-btn" aria-label={label} title={label} {...props}><Icon path={icon} /></button>
);

export const Tile = ({ icon, color, small }) => (
  <span className={`tile ${small ? "sm" : ""}`} style={color ? { "--c": color } : undefined}><Icon path={icon} size={small ? 18 : 22} /></span>
);

export const Badge = ({ color, icon, children }) => (
  <span className="badge" style={color ? { "--c": color } : undefined}>{icon && <Icon path={icon} size={13} />}{children}</span>
);

export function RoleBadge({ role }) {
  const m = ROLE_META[role] || ROLE_META.MEMBER;
  return <Badge color={m.color} icon={m.icon}>{m.label}</Badge>;
}

export function Avatar({ name, url, size = "" }) {
  const [failed, setFailed] = useState(null);
  if (url && failed !== url) {
    return <img className={`avatar ${size}`} src={url} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(url)} />;
  }
  const initials = String(name || "?").trim().split(/\s+/).filter((_, i, a) => i === 0 || i === a.length - 1).map((w) => w[0]).join("").toUpperCase();
  return <span className={`avatar ${size}`} aria-hidden="true">{initials}</span>;
}

export function PageHeader({ title, subtitle, children }) {
  return (
    <header className="page-head">
      <div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>
      {children && <div className="row wrap tight">{children}</div>}
    </header>
  );
}

export function Loading({ text = tr("Carregando...") }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setSlow(true), 6000);
    return () => clearTimeout(t);
  }, []);
  return (
    <div className="loading" role="status">
      <span className="spinner lg" />
      <span>{slow ? tr("O servidor está iniciando. Isso pode levar até um minuto.") : text}</span>
    </div>
  );
}

export const Empty = ({ icon, title, children, action }) => (
  <div className="empty"><Tile icon={icon} /><h3>{title}</h3>{children && <p>{children}</p>}{action}</div>
);

export const Banner = ({ kind = "", children, action }) => (
  <div className={`banner ${kind}`} role={kind === "error" ? "alert" : undefined}>
    <Icon path={kind ? mdiAlertCircleOutline : mdiInformationOutline} /><div className="grow">{children}</div>{action}
  </div>
);

export const ErrorBanner = ({ error, onRetry }) => (
  <Banner kind="error" action={onRetry && <Button variant="outline" size="sm" onClick={onRetry}>{tr("Tentar novamente")}</Button>}>{error.message}</Banner>
);

// Mostra carregando, erro ou o conteúdo de um useLoad.
export function Async({ state, children }) {
  if (state.error && !state.data) return <ErrorBanner error={state.error} onRetry={state.reload} />;
  if (!state.data) return <Loading />;
  return <>{state.error && <ErrorBanner error={state.error} onRetry={state.reload} />}{children(state.data)}</>;
}

/* ── Formulários ───────────────────────────────────────────────────────────── */
export const Field = ({ label, hint, className = "", children }) => (
  <label className={`field ${className}`}><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>
);

export const Input = ({ onValue, ...props }) => <input className="input" onChange={(e) => onValue(e.target.value)} {...props} />;
export const Textarea = ({ onValue, ...props }) => <textarea className="input" onChange={(e) => onValue(e.target.value)} {...props} />;
export const Select = ({ onValue, children, ...props }) => (
  <select className="input" onChange={(e) => onValue(e.target.value)} {...props}>{children}</select>
);

export const Switch = ({ label, hint, checked, onValue, disabled }) => (
  <label className="switch">
    <span><span className="strong">{label}</span>{hint && <><br /><span className="muted small">{hint}</span></>}</span>
    <input type="checkbox" role="switch" checked={checked} disabled={disabled} onChange={(e) => onValue(e.target.checked)} />
  </label>
);

export const Chip = ({ active, color, icon, children, ...props }) => (
  <button type="button" className="chip" aria-pressed={!!active} style={color ? { "--c": color } : undefined} {...props}>
    {icon && <Icon path={icon} size={16} />}{children}
  </button>
);

export function ColorPicker({ label = tr("Cor"), value, onValue }) {
  const list = !value || COLORS.some((c) => c.toLowerCase() === value.toLowerCase()) ? COLORS : [value, ...COLORS];
  return (
    <fieldset className="stack sm">
      <legend className="legend">{label}</legend>
      <div className="chips">
        {list.map((c) => (
          <button key={c} type="button" className="swatch" style={{ "--c": c }} aria-label={tr("Cor {0}", c)} aria-pressed={value?.toLowerCase() === c.toLowerCase()} onClick={() => onValue(c)} />
        ))}
      </div>
    </fieldset>
  );
}

export const Search = ({ value, onValue, placeholder }) => (
  <div className="search"><Icon path={mdiMagnify} /><Input type="search" value={value} onValue={onValue} placeholder={placeholder} aria-label={placeholder} /></div>
);

export function ImageInput({ label, value, onValue, contain, onBusy }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const pick = async (file) => {
    if (!file) return;
    setBusy(true);
    onBusy?.(true);
    try {
      onValue(await uploadImage(file));
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setBusy(false);
      onBusy?.(false);
    }
  };
  return (
    <div className="field">
      <span>{label}</span>
      <label className={`upload ${value ? "has" : ""} ${contain ? "contain" : ""}`}>
        <input type="file" className="sr-only" accept="image/jpeg,image/png,image/webp" aria-label={label} disabled={busy} onChange={(e) => { pick(e.target.files[0]); e.target.value = ""; }} />
        {busy ? <span className="spinner lg" /> : value ? <img src={value} alt="" /> : (
          <span className="stack sm" style={{ alignItems: "center" }}><Icon path={mdiImagePlusOutline} size={28} />{tr("Escolher imagem")}<small>{tr("JPG, PNG ou WEBP, até 10 MB")}</small></span>
        )}
      </label>
      {value && !busy && <div><Button variant="danger-text" size="sm" icon={mdiTrashCanOutline} onClick={() => onValue(null)}>{tr("Remover imagem")}</Button></div>}
    </div>
  );
}

export function GalleryInput({ label, value, onValue, onBusy }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const add = async (files) => {
    setBusy(true);
    onBusy?.(true);
    const urls = [...value];
    try {
      for (const f of files) urls.push(await uploadImage(f));
    } catch (e) {
      toast(e.message, "error");
    } finally {
      onValue(urls);
      setBusy(false);
      onBusy?.(false);
    }
  };
  return (
    <div className="stack sm">
      <span className="legend">{label}</span>
      {value.length > 0 && (
        <div className="gallery">
          {value.map((u) => <div key={u}><img src={u} alt="" /><IconButton icon={mdiClose} label={tr("Remover foto")} onClick={() => onValue(value.filter((x) => x !== u))} /></div>)}
        </div>
      )}
      <label className="upload" style={{ minHeight: 72 }}>
        <input type="file" multiple className="sr-only" accept="image/jpeg,image/png,image/webp" aria-label={label} disabled={busy} onChange={(e) => { add([...e.target.files]); e.target.value = ""; }} />
        {busy ? <span className="spinner" /> : <span>{tr("Adicionar fotos")}</span>}
      </label>
    </div>
  );
}

// Escolha de uma pessoa com busca. `people`: [{ id, name, email, photoUrl }]
export function PersonPicker({ people, onPick, placeholder = "Buscar pessoa pelo nome ou e-mail", exclude = [] }) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const skip = useMemo(() => new Set(exclude), [exclude]);
  const list = people.filter((p) => !skip.has(p.id) && matches(q, p.name, p.email));
  return (
    <div className="stack sm" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}>
      <div className="search" style={{ maxWidth: "none", flex: "none" }}>
        <Icon path={mdiMagnify} />
        <Input value={q} onValue={(v) => { setQ(v); setOpen(true); }} onFocus={() => setOpen(true)} placeholder={placeholder} aria-label={placeholder} onKeyDown={(e) => e.key === "Enter" && e.preventDefault()} />
      </div>
      {open && (
        // Segura o foco no campo: sem isto, no Safari a lista fecha antes do clique.
        <ul className="list card" onMouseDown={(e) => e.preventDefault()} style={{ maxHeight: 220, overflowY: "auto", boxShadow: "none" }}>
          {list.slice(0, 40).map((p) => (
            <li key={p.id} style={{ padding: 0 }}>
              <button type="button" className="row full" style={{ padding: "8px 14px", textAlign: "left" }} onClick={() => { onPick(p); setQ(""); setOpen(false); }}>
                <Avatar name={p.name} url={p.photoUrl} size="xs" /><span className="grow truncate"><b>{p.name}</b> <span className="muted small">{p.email}</span></span>
              </button>
            </li>
          ))}
          {!list.length && <li className="muted small">{tr("Ninguém encontrado.")}</li>}
        </ul>
      )}
    </div>
  );
}

export function Tabs({ value, onValue, items, label }) {
  const move = (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    const i = items.findIndex((t) => t.id === value);
    const next = items[(i + step + items.length) % items.length];
    onValue(next.id);
    e.currentTarget.querySelector(`[data-tab="${next.id}"]`)?.focus();
  };
  return (
    <div className="tabs" role="tablist" aria-label={label} onKeyDown={move}>
      {items.map((t) => (
        <button key={t.id} type="button" role="tab" data-tab={t.id} className="tab" aria-selected={value === t.id} tabIndex={value === t.id ? 0 : -1} onClick={() => onValue(t.id)}>
          {t.label}{t.count > 0 && <Badge color="var(--danger)">{t.count}</Badge>}
        </button>
      ))}
    </div>
  );
}

/* ── Janelas ───────────────────────────────────────────────────────────────── */
export function Dialog({ title, color, size = "", onClose, onSubmit, footer, children }) {
  const ref = useRef(null);
  const titleId = useId();
  useEffect(() => {
    const el = ref.current;
    if (!el.open) el.showModal();
    return () => el.close();
  }, []);
  const Body = onSubmit ? "form" : "div";
  return (
    <dialog ref={ref} className={size} aria-labelledby={titleId} style={color ? { "--c": color } : undefined}
      onCancel={(e) => { e.preventDefault(); if (e.target === ref.current) onClose(); }}>
      <div className="strip" />
      <Body className="dlg" onSubmit={onSubmit && ((e) => { e.preventDefault(); e.stopPropagation(); onSubmit(); })}>
        <div className="dlg-head"><h2 id={titleId}>{title}</h2><IconButton icon={mdiClose} label={tr("Fechar")} onClick={onClose} /></div>
        <div className="dlg-body">{children}</div>
        {footer && <div className="dlg-foot">{footer}</div>}
      </Body>
    </dialog>
  );
}

const FeedbackCtx = createContext(null);
export const useToast = () => useContext(FeedbackCtx).toast;
export const useConfirm = () => useContext(FeedbackCtx).confirm;

export function FeedbackProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [ask, setAsk] = useState(null);
  const box = useRef(null);
  const seq = useRef(0);

  const toast = useCallback((text, kind = "ok") => {
    const id = ++seq.current;
    setToasts((t) => [...t, { id, text, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), kind === "error" ? 8000 : 4000);
  }, []);

  // Como popover, os avisos ficam acima das janelas abertas.
  useEffect(() => {
    const el = box.current;
    if (!el?.showPopover) return;
    if (el.matches(":popover-open")) el.hidePopover();
    if (toasts.length) el.showPopover();
  }, [toasts]);

  const confirm = useCallback((opts) => new Promise((resolve) => setAsk({ ...opts, resolve })), []);
  const value = useMemo(() => ({ toast, confirm }), [toast, confirm]);
  const answer = (ok) => { ask.resolve(ok); setAsk(null); };

  return (
    <FeedbackCtx.Provider value={value}>
      {children}
      {ask && (
        <Dialog title={ask.title} size="narrow" color={ask.tone ? undefined : "var(--danger)"} onClose={() => answer(false)}
          footer={<><Button variant="outline" onClick={() => answer(false)}>{tr("Cancelar")}</Button><Button variant={ask.tone || "danger"} onClick={() => answer(true)}>{ask.action}</Button></>}>
          <p>{ask.text}</p>
        </Dialog>
      )}
      <div className="toasts" popover="manual" ref={box} role="status">
        {toasts.map((t) => <div key={t.id} className={`toast ${t.kind}`}><Icon path={t.kind === "error" ? mdiAlertCircleOutline : mdiCheckCircle} />{t.text}</div>)}
      </div>
    </FeedbackCtx.Provider>
  );
}

// Executa uma ação com estado de "salvando" e aviso de sucesso ou erro.
export function useAction() {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const run = useCallback(async (fn, okText) => {
    setBusy(true);
    try {
      await fn();
      if (okText) toast(okText);
      return true;
    } catch (e) {
      toast(e.message, "error");
      return false;
    } finally {
      setBusy(false);
    }
  }, [toast]);
  return [busy, run];
}
