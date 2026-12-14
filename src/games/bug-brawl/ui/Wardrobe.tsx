import { useMemo, useState } from 'react';
import { COSMETICS, SLOTS, fitsPlan, unlockText, type CosmeticDef, type CosmeticSlot, type Look } from '../data/cosmetics';
import { opponentById } from '../data/opponents';
import { PLAYABLE, SPECIES_BY_ID, type BodyPlan } from '../data/species';
import { hsl } from '../render/color';
import { star } from '../render/cosmeticArt';
import { artHeight, drawInsect, IDLE } from '../render/insectArt';
import type { BugSave } from '../progress/save';
import { ArtCanvas, InsectPic, insectBox } from './art';
import { Icon } from './icons';
import { Btn, Confirm, Screen, Tokens } from './kit';

const PLAN_NAMES: Record<BodyPlan, string> = { beetle: 'beetles', mantis: 'mantises', odonata: 'dragonflies', bee: 'bees', ant: 'ants', hopper: 'grasshoppers' };
const SLOT_ICON: Record<CosmeticSlot, string> = { paint: 'paint', wings: 'wing', pattern: 'sparkle', head: 'hat', neck: 'heart', back: 'shield', trail: 'sparkle', hits: 'bolt', victory: 'trophy', entrance: 'play', banner: 'flag', nameplate: 'star' };
/** One-word names for the tabs (the full name is read out). */
const SLOT_SHORT: Record<CosmeticSlot, string> = { paint: 'Colour', wings: 'Wings', pattern: 'Pattern', head: 'Hats', neck: 'Collars', back: 'Capes', trail: 'Trails', hits: 'Sparkles', victory: 'Cheer', entrance: 'Entrance', banner: 'Banner', nameplate: 'Name' };
const PREVIEW_ON_BUG = new Set<CosmeticSlot>(['paint', 'wings', 'pattern', 'head', 'neck', 'back']);

export function WardrobeScreen({
  save,
  tab,
  onTab,
  calm,
  onBack,
  onBuy,
  onEquip,
  onSelect,
}: {
  save: BugSave;
  tab: 'wardrobe' | 'shop';
  onTab: (t: 'wardrobe' | 'shop') => void;
  calm: boolean;
  onBack: () => void;
  onBuy: (id: string) => boolean;
  onEquip: (insect: string, slot: CosmeticSlot, id: string | null) => void;
  onSelect: (id: string) => void;
}) {
  const owned = PLAYABLE.filter((p) => save.insects[p.id]);
  const [insect, setInsect] = useState(save.selected);
  const [pickedSlot, setSlot] = useState<CosmeticSlot>('head');
  const [preview, setPreview] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<CosmeticDef | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const sp = SPECIES_BY_ID.get(insect)!;
  const rec = save.insects[insect];
  const plan = sp.art.plan;
  const previewItem = preview ? COSMETICS.find((c) => c.id === preview) : undefined;
  const previewPrice = previewItem && previewItem.unlock.type === 'shop' ? previewItem.unlock.price : null;
  const look: Look = useMemo(() => {
    const l = { ...rec.look };
    if (previewItem && fitsPlan(previewItem, plan)) l[previewItem.slot] = previewItem.id;
    return l;
  }, [rec.look, previewItem, plan]);

  // in My stuff, only show the kinds of things this child has
  const slots = tab === 'shop' ? SLOTS : SLOTS.filter((x) => COSMETICS.some((c) => c.slot === x.id && save.owned.includes(c.id)));
  const slot = slots.some((x) => x.id === pickedSlot) ? pickedSlot : (slots[0]?.id ?? 'head');
  const items = COSMETICS.filter((c) => c.slot === slot && (tab === 'shop' ? !save.owned.includes(c.id) : save.owned.includes(c.id)));
  const switchInsect = (dir: number) => {
    const i = owned.findIndex((p) => p.id === insect);
    const next = owned[(i + dir + owned.length) % owned.length];
    setInsect(next.id);
    setPreview(null);
    onSelect(next.id);
  };

  const tapItem = (c: CosmeticDef) => {
    const fits = fitsPlan(c, plan);
    if (tab === 'wardrobe') {
      if (!fits) {
        setPreview(c.id);
        return;
      }
      onEquip(insect, c.slot, rec.look[c.slot] === c.id ? null : c.id);
      setPreview(null);
    } else setPreview(c.id);
  };

  const doBuy = (c: CosmeticDef) => {
    setConfirm(null);
    if (onBuy(c.id)) {
      if (fitsPlan(c, plan)) onEquip(insect, c.slot, c.id);
      setFlash(c.id);
      setPreview(null);
      window.setTimeout(() => setFlash(null), 1400);
    }
  };

  return (
    <Screen title={tab === 'shop' ? 'Battle Shop' : 'Dress Up'} onBack={onBack} className="bb-wardrobe" right={<Tokens n={save.tokens} big />}>
      <div className="bb-two">
        <div className="bb-two__left bb-wardrobe__stage">
          <div className="bb-wardrobe__switch">
            <button type="button" className="bb-round" onClick={() => switchInsect(-1)} aria-label="Previous bug" disabled={owned.length < 2}>
              <Icon name="back" />
            </button>
            <button type="button" className="bb-round" onClick={() => switchInsect(1)} aria-label="Next bug" disabled={owned.length < 2}>
              <Icon name="back" style={{ transform: 'scaleX(-1)' }} />
            </button>
          </div>
          <Banner look={look} />
          <Preview species={insect} look={look} slot={previewItem?.slot ?? slot} calm={calm} />
          <Nameplate look={look} name={sp.name} />
          {previewItem && (
            <div className="bb-preview-note">
              {!fitsPlan(previewItem, plan) ? (
                <p>
                  <b>{previewItem.name}</b> doesn't fit {PLAN_NAMES[plan]}. It fits {(previewItem.plans ?? []).map((p) => PLAN_NAMES[p]).join(', ')}.
                </p>
              ) : tab === 'shop' ? (
                previewPrice !== null ? (
                  <Btn kind={save.tokens >= previewPrice ? 'gold' : 'soft'} onClick={() => (save.tokens >= previewPrice ? setConfirm(previewItem) : onBuy(previewItem.id))} label={`Buy ${previewItem.name} for ${previewPrice} Battle Tokens`}>
                    Buy {previewItem.name} · <Tokens n={previewPrice} />
                  </Btn>
                ) : (
                  <p>
                    <Icon name="lock" size={16} /> <b>{previewItem.name}</b>: {earnText(previewItem)}
                  </p>
                )
              ) : null}
              {tab === 'shop' && previewPrice !== null && fitsPlan(previewItem, plan) && save.tokens < previewPrice && <p className="bb-note">You need {previewPrice - save.tokens} more tokens. Win battles to get some!</p>}
            </div>
          )}
        </div>
        <div className="bb-two__right">
          <div className="bb-tabs" role="tablist">
            <button type="button" role="tab" aria-selected={tab === 'wardrobe'} className={`bb-tab${tab === 'wardrobe' ? ' is-on' : ''}`} onClick={() => { setPreview(null); onTab('wardrobe'); }}>
              <Icon name="hat" size={18} /> My stuff
            </button>
            <button type="button" role="tab" aria-selected={tab === 'shop'} className={`bb-tab${tab === 'shop' ? ' is-on' : ''}`} onClick={() => { setPreview(null); onTab('shop'); }}>
              <Icon name="shop" size={18} /> Shop
            </button>
          </div>
          <div className="bb-slots" role="tablist" aria-label="Kind of cosmetic">
            {slots.map((s) => (
              <button key={s.id} type="button" role="tab" aria-selected={slot === s.id} className={`bb-slot${slot === s.id ? ' is-on' : ''}`} aria-label={s.name} onClick={() => { setSlot(s.id); setPreview(null); }}>
                <Icon name={SLOT_ICON[s.id]} size={24} />
                {SLOT_SHORT[s.id]}
              </button>
            ))}
          </div>
          <div className="bb-items">
            {tab === 'wardrobe' && slots.length > 0 && (
              <button type="button" className={`bb-item${!rec.look[slot] ? ' is-on' : ''}`} onClick={() => onEquip(insect, slot, null)} aria-pressed={!rec.look[slot]}>
                <span className="bb-item__swatch bb-item__swatch--none">
                  <Icon name="close" size={26} />
                </span>
                <span className="bb-item__name">None</span>
              </button>
            )}
            {items.length === 0 &&
              (tab === 'shop' ? (
                <p className="bb-empty">You have all of these. Amazing!</p>
              ) : (
                <div className="bb-empty">
                  <p>Nothing to wear yet!</p>
                  <Btn kind="gold" icon="shop" onClick={() => onTab('shop')}>
                    Go to the Shop
                  </Btn>
                </div>
              ))}
            {items.map((c) => {
              const fits = fitsPlan(c, plan);
              const on = rec.look[c.slot] === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`bb-item${on ? ' is-on' : ''}${!fits ? ' is-nofit' : ''}${preview === c.id ? ' is-preview' : ''}${flash === c.id ? ' is-flash' : ''}`}
                  onClick={() => tapItem(c)}
                  aria-pressed={tab === 'wardrobe' ? on : preview === c.id}
                  aria-label={`${c.name}${tab === 'shop' ? (c.unlock.type === 'shop' ? `, ${c.unlock.price} tokens` : `, ${earnText(c)}`) : ''}${!fits ? `, doesn't fit ${PLAN_NAMES[plan]}` : ''}`}
                >
                  <ItemSwatch c={c} species={insect} fits={fits} />
                  <span className="bb-item__name">{c.name}</span>
                  {tab === 'shop' && (c.unlock.type === 'shop' ? <Tokens n={c.unlock.price} /> : <span className="bb-item__earn"><Icon name="lock" size={12} /> Earn it</span>)}
                  {on && <Icon name="check" size={16} className="bb-item__check" />}
                </button>
              );
            })}
          </div>
        </div>
      </div>
      {confirm && confirm.unlock.type === 'shop' && (
        <Confirm title="Buy this?" yes={<>Buy · <Tokens n={confirm.unlock.price} /></>} onYes={() => doBuy(confirm)} onNo={() => setConfirm(null)}>
          <p>
            <b>{confirm.name}</b> costs {confirm.unlock.price} tokens. You have {save.tokens}, so you'll have <b>{save.tokens - confirm.unlock.price}</b> left.
          </p>
        </Confirm>
      )}
    </Screen>
  );
}

function earnText(c: CosmeticDef): string {
  if (c.unlock.type === 'boss') return `Beat ${opponentById(c.unlock.boss).name} to earn it.`;
  if (c.unlock.type === 'achievement') return 'Earn a special award to get it.';
  return `${unlockText(c.unlock)} to earn it.`;
}

function ItemSwatch({ c, species, fits }: { c: CosmeticDef; species: string; fits: boolean }) {
  if (PREVIEW_ON_BUG.has(c.slot) && fits) return <InsectPic species={species} size={88} height={62} look={{ [c.slot]: c.id }} className="bb-item__pic" fit />;
  const bg = c.colors.length > 2 ? `linear-gradient(135deg, ${c.colors.join(', ')})` : `linear-gradient(135deg, ${c.colors[0]}, ${c.colors[1] ?? c.colors[0]})`;
  return (
    <span className="bb-item__swatch" style={{ background: bg }}>
      <Icon name={SLOT_ICON[c.slot]} size={26} />
    </span>
  );
}

function Banner({ look }: { look: Look }) {
  const c = COSMETICS.find((x) => x.id === look.banner);
  if (!c) return null;
  return (
    <div className="bb-banner" style={{ background: `linear-gradient(180deg, ${c.colors[0]}, ${c.colors[0]}DD)`, color: c.colors[1] }} aria-label={`Banner: ${c.name}`}>
      <Icon name={c.art === 'sun' ? 'glow' : c.art === 'moon' ? 'eye' : c.art === 'bolt' ? 'bolt' : c.art === 'heart' ? 'heart' : c.art === 'crown' ? 'crown' : 'leaf'} size={22} />
    </div>
  );
}

function Nameplate({ look, name }: { look: Look; name: string }) {
  const c = COSMETICS.find((x) => x.id === look.nameplate);
  if (!c) return <div className="bb-plate">{name}</div>;
  const bg = c.art === 'rainbow' ? `linear-gradient(90deg, ${c.colors.join(', ')})` : c.colors[0];
  return (
    <div className={`bb-plate bb-plate--${c.art}`} style={{ background: bg, borderColor: c.colors[1] }}>
      {name}
    </div>
  );
}

/** Live preview: the bug walks in place showing its trail, attack sparkles or victory pose. */
function Preview({ species, look, slot, calm }: { species: string; look: Look; slot: CosmeticSlot; calm: boolean }) {
  const sp = SPECIES_BY_ID.get(species)!;
  const trail = COSMETICS.find((c) => c.id === look.trail);
  const hits = COSMETICS.find((c) => c.id === look.hits);
  const victory = COSMETICS.find((c) => c.id === look.victory);
  const entrance = COSMETICS.find((c) => c.id === look.entrance);
  const showWalk = slot === 'trail';
  const showHits = slot === 'hits';
  const showVictory = slot === 'victory';
  const showEntrance = slot === 'entrance';
  const draw = (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => {
    const ah = artHeight(sp.art);
    let s = Math.min((w * 0.7) / 125, (h * 0.66) / ah);
    let gx = w / 2;
    const box = insectBox(species, look);
    if (box) {
      s = Math.min(s, (w * 0.88) / (box.right - box.left), (h * 0.78) / -box.top);
      gx -= ((box.left + box.right) / 2) * s;
    }
    const gy = h * 0.86;
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    ctx.beginPath();
    ctx.ellipse(gx, gy, 52 * s, 8 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    // trail particles streaming behind
    if (showWalk && trail) {
      for (let i = 0; i < 14; i++) {
        const k = ((t * 0.9 + i / 14) % 1);
        const px = gx - 30 * s - k * w * 0.4;
        const py = gy - 30 * s - Math.sin(i * 2.3 + t) * 10 - k * 20;
        ctx.globalAlpha = 1 - k;
        const col = trail.art === 'rainbow' ? hsl(t * 200 + i * 40, 90, 65) : trail.colors[i % trail.colors.length];
        ctx.fillStyle = col;
        if (trail.art === 'sparkle' || trail.art === 'aura') {
          star(ctx, px, py, 5, 2.2, 5);
          ctx.fill();
        } else if (trail.art === 'bubble') {
          ctx.strokeStyle = col;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(px, py, 5, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.ellipse(px, py, trail.art === 'leaf' || trail.art === 'petal' ? 6 : 3.5, 3, i, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    }
    let entY = 0;
    let entS = 1;
    if (showEntrance && entrance) {
      const e = Math.min(1, (t % 2.4) / 1.2);
      if (entrance.art === 'drop') entY = -(1 - e) * (1 - e) * h;
      else if (entrance.art === 'dig' || entrance.art === 'sparkle') entS = e;
      else if (entrance.art === 'leaf') entY = -(1 - e) * h * 0.6;
    }
    ctx.save();
    let rot = 0;
    let vy = 0;
    let sx = 1;
    const v = showVictory ? t % 2 : -1;
    if (showVictory) {
      const kind = victory?.art;
      if (kind === 'flip') rot = -((v % 1.6) / 1.6 < 0.4 ? ((v % 1.6) / 0.64) * Math.PI * 2 : 0);
      else if (kind === 'spin') sx = Math.cos(v * 6);
      else if (kind === 'dance') rot = Math.sin(v * 8) * 0.2;
      else vy = -Math.abs(Math.sin(v * 5)) * 20;
    }
    ctx.translate(gx, gy + vy + entY);
    ctx.translate(0, -30 * s);
    ctx.rotate(rot);
    ctx.translate(0, 30 * s);
    ctx.scale(s * sx * entS, s * entS);
    if (sp.art.plan === 'odonata' || sp.art.plan === 'bee') ctx.translate(0, -14);
    const attack = showHits ? (t % 1.2) / 0.5 : 0;
    drawInsect(ctx, sp.art, { ...IDLE, t, walk: showWalk ? t * 9 : 0, moving: showWalk ? 1 : 0, attack: attack < 1 ? attack : 0, heavy: true, victory: showVictory ? v : -1, windup: showVictory && victory?.art === 'flex' ? 0.6 + Math.sin(v * 5) * 0.4 : 0 }, look);
    ctx.restore();
    if (showHits && hits) {
      const k = (t % 1.2) / 0.5;
      if (k > 0.4 && k < 1.6) {
        const hx = gx + 70 * s;
        const hy = gy - 30 * s;
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2;
          const r = (k - 0.4) * 40;
          ctx.fillStyle = hits.art === 'rainbow' ? hsl(i * 36, 90, 65) : hits.colors[i % hits.colors.length];
          ctx.globalAlpha = Math.max(0, 1.6 - k);
          star(ctx, hx + Math.cos(a) * r, hy + Math.sin(a) * r * 0.7, 4, 1.8, 5);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
    }
    if (showVictory && victory?.art === 'fireworks') {
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const k = (t % 1) * 60;
        ctx.fillStyle = victory.colors[i % 3];
        ctx.globalAlpha = 1 - (t % 1);
        ctx.beginPath();
        ctx.arc(w * 0.75 + Math.cos(a) * k, h * 0.25 + Math.sin(a) * k, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  };
  return <ArtCanvas draw={draw} width={320} height={220} animate={!calm || showWalk || showHits || showVictory || showEntrance} className="bb-wardrobe__canvas" label={`${sp.name} preview`} redraw={JSON.stringify(look) + slot} />;
}
