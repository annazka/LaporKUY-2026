"use client";
import { voucherLabel } from '@/lib/voucher-labels';
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Ticket, Gift, X, Check } from "lucide-react";
import { AuthLink } from "./auth-modal";
import type { Voucher } from "@/lib/types";
import { formatDate } from "@/lib/types";
import { jakartaDate } from "@/lib/rules.mjs";
type Redemption = {
  id: string;
  code: string;
  voucher_id: string;
  created_at: string;
};
export function LandingVouchers({
  vouchers,
  balance,
  signedIn,
  failed,
  accountFailed,
  redemptions,
  catalog = false,
}: {
  catalog?: boolean;
  vouchers: Voucher[];
  balance: number;
  signedIn: boolean;
  failed: boolean;
  accountFailed: boolean;
  redemptions: Redemption[];
}) {
  const [query, setQuery] = useState(""), [category, setCategory] = useState("all"), [availability, setAvailability] = useState("all");
  const [selected, setSelected] = useState<Voucher | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [code, setCode] = useState("");
  const dialog = useRef<HTMLDialogElement>(null),
    inFlight = useRef(false),
    router = useRouter();
  const visible = selected !== null;
  useEffect(() => {
    if (!visible) return;
    const element = dialog.current,
      previous = document.activeElement as HTMLElement | null,
      overflow = document.body.style.overflow;
    element?.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      element?.close();
      document.body.style.overflow = overflow;
      previous?.focus({ preventScroll: true });
    };
  }, [visible]);
  function open(v: Voucher) {
    setError("");
    setCode("");
    setSelected(v);
  }
  function close() {
    if (!inFlight.current) setSelected(null);
  }
  async function redeem() {
    if (!selected || inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/rewards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: selected.id }),
        signal: AbortSignal.timeout(20000),
      });
      const result = await response.json();
      if (!response.ok)
        throw new Error(result.error || "Redemption failed.");
      if (typeof result.code !== "string" || !result.code)
        throw new Error(
          "No code received. Check your history before trying again.",
        );
      setCode(result.code);
      router.refresh();
    } catch (e) {
      setError(
        e instanceof TypeError || e instanceof DOMException
          ? "The connection dropped. Check your redemption history before trying again."
          : e instanceof Error
            ? e.message
            : "Redemption failed.",
      );
      router.refresh();
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }
  const available = (v: Voucher) =>
    v.stock > 0 && v.valid_until >= jakartaDate();
  const categories = [...new Set(vouchers.map(v => v.category))].sort();
  const filtered = catalog ? vouchers.filter(v =>
    (category === "all" || v.category === category) &&
    `${voucherLabel(v.name)} ${voucherLabel(v.description)} ${voucherLabel(v.category)}`.toLocaleLowerCase("id-ID").includes(query.trim().toLocaleLowerCase("id-ID")) &&
    (availability === "all" || (available(v) && (availability !== "affordable" || (!accountFailed && v.cost <= balance))))
  ) : vouchers.slice(0, 3);
  const art = (v: Voucher) =>
    v.category === "Edukasi"
      ? "museum"
      : v.category === "Olahraga"
        ? "sport"
        : "park";
  return (
    <section
      id="voucher"
      className={catalog ? "landing-vouchers voucher-catalog" : "container section landing-vouchers"}
      aria-labelledby="voucher-title"
    >
      <div className="section-heading">
        <div>
          {catalog ? <h1 id="voucher-title">Voucher</h1> : <h2 id="voucher-title">
            Redeem points
            <br />
            <span>for demo vouchers.</span>
          </h2>}
        </div>
        <div className="landing-point-balance">
          <Gift size={23} />
          <div>
            <small>Demo points</small>
            <strong>
              {signedIn
                ? accountFailed
                  ? "Unavailable"
                  : `${balance.toLocaleString("en-US")} points`
                : "Sign in to see your balance"}
            </strong>
          </div>
        </div>
      </div>
      <div className="voucher-disclaimer">
        <Ticket size={19} />
        <p>
          Demo program · Points and vouchers cannot be used as real tickets or partner offers.
        </p>
      </div>
      {catalog && <div className="voucher-filters">
        <label>Search vouchers<input aria-label="Search vouchers" type="search" placeholder="Voucher name or description" value={query} onChange={e => setQuery(e.target.value)}/></label>
        <label>Category<select aria-label="Category" value={category} onChange={e => setCategory(e.target.value)}><option value="all">All categories</option>{categories.map(c => <option key={c} value={c}>{voucherLabel(c)}</option>)}</select></label>
        <label>Availability<select aria-label="Availability" value={availability} onChange={e => setAvailability(e.target.value)}><option value="all">All vouchers</option><option value="available">In stock</option><option value="affordable" disabled={accountFailed}>Within my point balance</option></select></label>
      </div>}
      {failed ? (
        <p role="status">
          Vouchers could not load. Reload the page to try again.
        </p>
      ) : !vouchers.length ? (
        <p>No vouchers yet. Check back later.</p>
      ) : !filtered.length ? <div className="voucher-filter-empty"><p role="status">No vouchers match the filters.</p><button className="button secondary" onClick={() => {setQuery("");setCategory("all");setAvailability("all");}}>Reset filters</button></div> : (
        <div className="landing-voucher-grid">
          {filtered.map((v) => (
            <article className="landing-voucher-card" key={v.id}>
              <div className="voucher-destination">
                <img
                  src={`/media/vouchers/${art(v)}.jpg`}
                  alt={`Illustration ${voucherLabel(v.category).toLowerCase()}`}
                  loading="lazy"
                />
                <span>Demo</span>
                <small>Illustrative photo</small>
              </div>
              <div className="landing-voucher-content">
                <small>{voucherLabel(v.category)}</small>
                <h3>{voucherLabel(v.name)}</h3>
                <p>{voucherLabel(v.description)}</p>
                <div className="ticket-perforation" />
                <div className="landing-voucher-cost">
                  <strong>
                    {v.cost.toLocaleString("en-US")} <small>points</small>
                  </strong>
                  <span>
                    {available(v) ? `${v.stock} available` : "Unavailable"}
                  </span>
                </div>
                <button
                  className="button secondary full"
                  type="button"
                  onClick={() => open(v)}
                >
                  View vouchers <ArrowUpRight size={17} />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
      <p className="section-footnote">
        Demo points are awarded after a repair is confirmed. The original reporter earns 100 points and additional reporters earn 20.
      </p>
      {signedIn && accountFailed && (
        <p role="status">
          Balance and history could not load. Redemption is temporarily disabled.
        </p>
      )}
      {signedIn && redemptions.length > 0 && (
        <details className="voucher-history">
          <summary>Your demo vouchers · {redemptions.length} redemptions</summary>
          {redemptions.map((r) => (
            <div key={r.id}>
              <span>
                {voucherLabel(vouchers.find((v) => v.id === r.voucher_id)?.name || "Demo voucher")}
                <small>{formatDate(r.created_at)}</small>
              </span>
              <code>{r.code}</code>
            </div>
          ))}
        </details>
      )}
      <dialog
        ref={dialog}
        className="voucher-dialog"
        aria-labelledby="voucher-dialog-title"
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            const b = e.currentTarget.getBoundingClientRect();
            if (
              e.clientX < b.left ||
              e.clientX > b.right ||
              e.clientY < b.top ||
              e.clientY > b.bottom
            )
              close();
          }
        }}
      >
        {selected && (
          <>
            <button
              type="button"
              className="voucher-dialog-close"
              aria-label="Close voucher details"
              disabled={busy}
              onClick={close}
            >
              <X size={20} />
            </button>
            <span className="voucher-modal-tag">
              <Ticket size={16} /> Demo vouchers
            </span>
            <h2 id="voucher-dialog-title">{voucherLabel(selected.name)}</h2>
            <p>{voucherLabel(selected.description)}</p>
            <dl>
              <div>
                <dt>Points required</dt>
                <dd>{selected.cost.toLocaleString("en-US")} points</dd>
              </div>
              <div>
                <dt>Current stock</dt>
                <dd>{selected.stock}</dd>
              </div>
              <div>
                <dt>Expires on</dt>
                <dd>{formatDate(selected.valid_until)}</dd>
              </div>
            </dl>
            <p className="voucher-modal-terms">
              Redeeming deducts demo points and stock. Codes are for LaporKUY! testing only and cannot be used at attractions or partner locations.
            </p>
            {code ? (
              <div className="voucher-success" role="status">
                <Check size={22} />
                <strong>Demo voucher redeemed</strong>
                <code>{code}</code>
                <p>Your code is saved in your voucher history below.</p>
              </div>
            ) : (
              <>
                {error && (
                  <p className="voucher-error" role="alert">
                    {error}
                  </p>
                )}
                {signedIn ? (
                  <>
                    <button
                      className="button full"
                      type="button"
                      disabled={
                        busy ||
                        accountFailed ||
                        !available(selected) ||
                        balance < selected.cost
                      }
                      onClick={redeem}
                    >
                      {busy
                        ? "Redeeming…"
                        : !available(selected)
                          ? "Voucher unavailable"
                          : accountFailed
                            ? "Balance unavailable"
                            : balance < selected.cost
                              ? "Not enough points"
                              : `Redeem ${selected.cost} points`}
                    </button>
                    <p className="section-footnote">
                      Your balance:{" "}
                      {accountFailed
                        ? "unavailable"
                        : `${balance.toLocaleString("en-US")} points`}
                    </p>
                  </>
                ) : (
                  <div onClick={close}>
                    <AuthLink className="button full" next="/profile/vouchers">
                      Sign in to redeem <ArrowUpRight size={16} />
                    </AuthLink>
                  </div>
                )}
              </>
            )}
          </>
        )}
      </dialog>
    </section>
  );
}
