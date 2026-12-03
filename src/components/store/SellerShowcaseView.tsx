import React, { useEffect, useRef, useState } from 'react';
import {
  Download,
  Copy,
  Check,
  Code2,
  Bot,
  ShieldCheck,
  Layers,
  ArrowRight,
  Image as ImageIcon,
} from 'lucide-react';
import emblemArt from '../../assets/images/blackxera_selling_pfp_1796144657624.jpg';
import studioShowcaseArt from '../../assets/images/blackxera_code_showcase_1796144658687.jpg';
import { SmmPackage } from '../../types/store';

interface SellerShowcaseViewProps {
  storeName: string;
  packages: SmmPackage[];
  onPurchasePackage: (pkg: SmmPackage, targetInput: string) => void;
}

type PosterFormat = 'pfp' | 'poster';

export const SellerShowcaseView: React.FC<SellerShowcaseViewProps> = ({
  storeName,
  packages,
  onPurchasePackage,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [format, setFormat] = useState<PosterFormat>('pfp');
  const [brandTitle, setBrandTitle] = useState(storeName || 'BlackXera.Store');
  const [sellerHandle, setSellerHandle] = useState('@SHIVAMH4REEE');
  const [channelHandle, setChannelHandle] = useState('@BOT_CODE_MEKAR');
  const [repoLabel, setRepoLabel] = useState('github.com/vinitgodara453-collab/blackxera');
  const [copiedCaption, setCopiedCaption] = useState(false);
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [artLoaded, setArtLoaded] = useState(false);
  const loadedEmblemRef = useRef<HTMLImageElement | null>(null);
  const loadedStudioRef = useRef<HTMLImageElement | null>(null);

  const sourcePackages = packages.filter((p) => p.category === 'Source & Panels');

  const rateItems = [
    {
      label: 'Website Code + Repo',
      sub: 'Full BlackXera.Store React + Vite + Admin',
      price: '₹299',
      icon: Code2,
    },
    {
      label: 'Telegram Bot Code',
      sub: 'OTP & Store Automation Bot Source',
      price: '₹250',
      icon: Bot,
    },
    {
      label: 'Personal Panel',
      sub: 'Private Admin + UPI + API Full Setup',
      price: '₹450',
      icon: ShieldCheck,
    },
    {
      label: 'Normal Panel',
      sub: 'Standard Store & Reseller Panel Ready',
      price: '₹230',
      icon: Layers,
    },
  ];

  // Preload generated obsidian/emerald assets for crisp canvas compositing
  useEffect(() => {
    let mounted = true;
    let readyCount = 0;

    const markReady = () => {
      readyCount += 1;
      if (mounted && readyCount >= 2) {
        setArtLoaded(true);
      }
    };

    const img1 = new Image();
    img1.crossOrigin = 'anonymous';
    img1.onload = () => {
      loadedEmblemRef.current = img1;
      markReady();
    };
    img1.onerror = markReady;
    img1.src = emblemArt;

    const img2 = new Image();
    img2.crossOrigin = 'anonymous';
    img2.onload = () => {
      loadedStudioRef.current = img2;
      markReady();
    };
    img2.onerror = markReady;
    img2.src = studioShowcaseArt;

    return () => {
      mounted = false;
    };
  }, []);

  // Render crisp HD Canvas PFP (1080x1080) or Wide Promo Card (1200x900)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isPfp = format === 'pfp';
    const W = isPfp ? 1080 : 1200;
    const H = isPfp ? 1080 : 900;
    canvas.width = W;
    canvas.height = H;

    // 1. Deep Obsidian Base
    ctx.fillStyle = '#060608';
    ctx.fillRect(0, 0, W, H);

    // 2. Backdrop Artwork with Controlled Scrim
    const bgImg = isPfp ? loadedEmblemRef.current : loadedStudioRef.current;
    if (bgImg) {
      ctx.save();
      ctx.globalAlpha = isPfp ? 0.36 : 0.28;
      const scale = Math.max(W / bgImg.width, H / bgImg.height);
      const dw = bgImg.width * scale;
      const dh = bgImg.height * scale;
      ctx.drawImage(bgImg, (W - dw) / 2, (H - dh) / 2, dw, dh);
      ctx.restore();
    }

    // Subtle radial emerald vignette
    const grad = ctx.createRadialGradient(W * 0.5, H * 0.24, 40, W * 0.5, H * 0.5, W * 0.78);
    grad.addColorStop(0, 'rgba(16, 185, 129, 0.16)');
    grad.addColorStop(0.55, 'rgba(6, 6, 8, 0.78)');
    grad.addColorStop(1, 'rgba(6, 6, 8, 0.96)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Outer Architectural Frame
    const pad = isPfp ? 44 : 48;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(pad, pad, W - pad * 2, H - pad * 2, 32);
    ctx.stroke();

    // Top-right Emblem Thumbnail (when in poster mode or header badge)
    if (loadedEmblemRef.current) {
      const thumbSize = isPfp ? 136 : 120;
      const tx = isPfp ? pad + 36 : W - pad - thumbSize - 36;
      const ty = pad + 34;

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(tx, ty, thumbSize, thumbSize, 26);
      ctx.clip();
      ctx.drawImage(loadedEmblemRef.current, tx, ty, thumbSize, thumbSize);
      ctx.restore();

      ctx.strokeStyle = 'rgba(16, 185, 129, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(tx, ty, thumbSize, thumbSize, 26);
      ctx.stroke();
    }

    // Header Typography
    const headerX = isPfp ? pad + 200 : pad + 42;
    const headerY = pad + 72;

    ctx.fillStyle = '#34D399';
    ctx.font = '600 22px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('OFFICIAL SOURCE & PANEL STORE', headerX, headerY);

    ctx.fillStyle = '#F4F4F5';
    ctx.font = '700 54px "Outfit", system-ui, sans-serif';
    ctx.fillText(brandTitle || 'BlackXera.Store', headerX, headerY + 58);

    ctx.fillStyle = '#A1A1AA';
    ctx.font = '500 23px "JetBrains Mono", monospace';
    ctx.fillText(repoLabel, headerX, headerY + 96);

    // Divider Line
    const divY = isPfp ? 270 : 244;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(pad + 36, divY);
    ctx.lineTo(W - pad - 36, divY);
    ctx.stroke();

    // Rate Rows (Crisp Real Price Cards)
    const rowStartY = divY + 34;
    const rowHeight = isPfp ? 146 : 122;
    const rowGap = isPfp ? 18 : 16;
    const cardW = W - (pad + 36) * 2;

    const rows = [
      { title: 'Website Full Code & Repo', desc: 'BlackXera Store + Admin Console + UPI QR', price: '₹299' },
      { title: 'Telegram Store & OTP Bot', desc: 'Complete Bot Source Code + Wallet System', price: '₹250' },
      { title: 'Personal Private Panel', desc: 'Full Custom Admin Panel + BharatPe/OTP API', price: '₹450' },
      { title: 'Normal Panel', desc: 'Standard Store & Reseller Panel Ready', price: '₹230' },
    ];

    rows.forEach((row, idx) => {
      const y = rowStartY + idx * (rowHeight + rowGap);
      const x = pad + 36;

      // Surface Container
      ctx.fillStyle = idx === 0 ? 'rgba(16, 185, 129, 0.09)' : 'rgba(13, 14, 18, 0.88)';
      ctx.beginPath();
      ctx.roundRect(x, y, cardW, rowHeight, 22);
      ctx.fill();

      ctx.strokeStyle = idx === 0 ? 'rgba(16, 185, 129, 0.45)' : 'rgba(255, 255, 255, 0.09)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(x, y, cardW, rowHeight, 22);
      ctx.stroke();

      // Title & Sub
      ctx.fillStyle = '#F4F4F5';
      ctx.font = `700 ${isPfp ? 33 : 30}px "Outfit", system-ui, sans-serif`;
      ctx.fillText(row.title, x + 32, y + (isPfp ? 60 : 52));

      ctx.fillStyle = '#9CA3AF';
      ctx.font = `400 ${isPfp ? 22 : 20}px "Plus Jakarta Sans", system-ui, sans-serif`;
      ctx.fillText(row.desc, x + 32, y + (isPfp ? 100 : 88));

      // Right-Aligned Price
      ctx.save();
      ctx.textAlign = 'right';
      ctx.fillStyle = '#10B981';
      ctx.font = `700 ${isPfp ? 48 : 42}px "Outfit", system-ui, sans-serif`;
      ctx.fillText(row.price, x + cardW - 32, y + (isPfp ? 88 : 76));
      ctx.restore();
    });

    // Footer Contact Strip
    const footY = H - pad - 34;
    ctx.fillStyle = '#A1A1AA';
    ctx.font = '600 24px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(`DM to Buy: ${sellerHandle}`, pad + 40, footY);

    ctx.save();
    ctx.textAlign = 'right';
    ctx.fillStyle = '#34D399';
    ctx.font = '600 24px "JetBrains Mono", monospace';
    ctx.fillText(`Channel: ${channelHandle} · UPI Instant`, W - pad - 40, footY);
    ctx.restore();
  }, [format, brandTitle, sellerHandle, channelHandle, repoLabel, artLoaded]);

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download =
      format === 'pfp'
        ? 'blackxera-selling-pfp-1080x1080.png'
        : 'blackxera-rate-card-1200x900.png';
    a.click();
  };

  const handleDownloadRawEmblem = () => {
    const a = document.createElement('a');
    a.href = emblemArt;
    a.download = 'blackxera-emblem-avatar.jpg';
    a.click();
  };

  const sellingCaption = `${brandTitle} — Full Source Code & Panel Sale

• Website Full Code + GitHub Repo — ₹299
• Telegram Store & OTP Bot Code — ₹250
• Personal Private Panel (Full Setup) — ₹450
• Normal Panel (Ready Store Access) — ₹230

Live Repo: https://${repoLabel}
Instant Delivery via UPI · DM ${sellerHandle} · Channel ${channelHandle}`;

  const handleCopyCaption = () => {
    navigator.clipboard?.writeText(sellingCaption);
    setCopiedCaption(true);
    window.setTimeout(() => setCopiedCaption(false), 1800);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-zinc-800/80 pb-5">
        <div>
          <div className="text-xs font-medium text-emerald-400">
            Official Source &amp; Panel Catalog
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-zinc-100 mt-1">
            Selling PFP Studio &amp; Source Packages
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            Download your ready-to-post Telegram/WhatsApp selling PFP or order website code, bot source, and panels directly.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#0D0E12] border border-zinc-800 rounded-xl self-start">
          <button
            type="button"
            onClick={() => setFormat('pfp')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              format === 'pfp'
                ? 'bg-emerald-500/15 text-emerald-400'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Square PFP (1:1)
          </button>
          <button
            type="button"
            onClick={() => setFormat('poster')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              format === 'poster'
                ? 'bg-emerald-500/15 text-emerald-400'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Promo Card (4:3)
          </button>
        </div>
      </div>

      {/* PFP Preview & Controls Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Crisp Rendered PFP Canvas */}
        <div className="lg:col-span-7 bg-[#0D0E12] border border-zinc-800/90 rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>
              {format === 'pfp' ? '1080 × 1080 px · Square Selling DP' : '1200 × 900 px · Channel Promo Card'}
            </span>
            <span className="font-mono text-emerald-400">PNG Ready</span>
          </div>

          <div className="rounded-xl overflow-hidden border border-zinc-800 bg-[#060608] flex items-center justify-center">
            <canvas
              ref={canvasRef}
              className="w-full h-auto max-h-[560px] object-contain block"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleDownloadPng}
              className="inline-flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs sm:text-sm py-2.5 px-5 rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4" />
              <span>Download {format === 'pfp' ? 'Selling PFP' : 'Promo Card'} PNG</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadRawEmblem}
              className="inline-flex items-center gap-2 bg-[#121318] hover:bg-zinc-800 border border-zinc-700/80 text-zinc-200 font-medium text-xs sm:text-sm py-2.5 px-4 rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              <ImageIcon className="w-4 h-4 text-emerald-400" />
              <span>Download Raw Emblem DP</span>
            </button>
          </div>
        </div>

        {/* Right: Quick Customization + Copy Post */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-[#0D0E12] border border-zinc-800/90 rounded-2xl p-5 space-y-4">
            <div className="text-sm font-bold text-zinc-100 font-display">
              Included Rate Sheet
            </div>

            <div className="divide-y divide-zinc-800/80">
              {rateItems.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.label} className="py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-zinc-100 truncate">
                          {item.label}
                        </div>
                        <div className="text-xs text-zinc-400 truncate">{item.sub}</div>
                      </div>
                    </div>
                    <div className="font-display text-lg font-bold text-emerald-400 tabular-nums shrink-0">
                      {item.price}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-[#0D0E12] border border-zinc-800/90 rounded-2xl p-5 space-y-3">
            <div className="text-sm font-bold text-zinc-100 font-display">
              Customize PFP Labels
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Store Name</label>
                <input
                  type="text"
                  value={brandTitle}
                  onChange={(e) => setBrandTitle(e.target.value)}
                  className="w-full bg-[#060608] border border-zinc-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs text-zinc-100 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Seller DM Handle</label>
                <input
                  type="text"
                  value={sellerHandle}
                  onChange={(e) => setSellerHandle(e.target.value)}
                  className="w-full bg-[#060608] border border-zinc-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs text-zinc-100 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Channel Link</label>
                <input
                  type="text"
                  value={channelHandle}
                  onChange={(e) => setChannelHandle(e.target.value)}
                  className="w-full bg-[#060608] border border-zinc-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs text-zinc-100 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">GitHub Repo Label</label>
                <input
                  type="text"
                  value={repoLabel}
                  onChange={(e) => setRepoLabel(e.target.value)}
                  className="w-full bg-[#060608] border border-zinc-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs font-mono text-zinc-100 focus:outline-none"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={handleCopyCaption}
              className="w-full inline-flex items-center justify-center gap-2 bg-[#121318] hover:bg-zinc-800 border border-zinc-700/80 text-zinc-100 font-medium text-xs py-2.5 px-4 rounded-xl transition-colors"
            >
              {copiedCaption ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Copied Telegram Selling Post</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Copy Telegram Selling Post Caption</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Live Storefront Order Grid for Website Code, Bot Code & Panels */}
      <div className="space-y-4">
        <div className="flex items-center justify-between border-b border-zinc-800/80 pb-3">
          <div>
            <h2 className="font-display text-lg font-bold text-zinc-100">
              Buy Code, Bot &amp; Panel Access
            </h2>
            <p className="text-xs text-zinc-400">
              Instant checkout using your unified BlackXera.Store wallet.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {sourcePackages.map((pkg) => (
            <div
              key={pkg.id}
              className="bg-[#0D0E12] border border-zinc-800/90 rounded-2xl p-5 flex flex-col justify-between space-y-4"
            >
              <div>
                <div className="flex items-center justify-between text-xs text-zinc-400 mb-2">
                  <span className="text-emerald-400 font-medium">{pkg.category}</span>
                  <span>{pkg.deliverySpeed}</span>
                </div>
                <h3 className="font-display text-base font-bold text-zinc-100">
                  {pkg.name}
                </h3>
                <p className="text-xs text-zinc-400 mt-1">{pkg.unitLabel}</p>
              </div>

              <div className="space-y-3 pt-2 border-t border-zinc-800/80">
                <input
                  type="text"
                  value={inputs[pkg.id] || ''}
                  onChange={(e) =>
                    setInputs((prev) => ({ ...prev, [pkg.id]: e.target.value }))
                  }
                  placeholder={pkg.inputPlaceholder}
                  className="w-full bg-[#060608] border border-zinc-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-600 focus:outline-none"
                />

                <div className="flex items-center justify-between gap-2">
                  <div className="font-display text-xl font-bold text-zinc-100 tabular-nums">
                    ₹{pkg.priceInr}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const target = (inputs[pkg.id] || '').trim();
                      if (!target) return;
                      onPurchasePackage(pkg, target);
                      setInputs((prev) => ({ ...prev, [pkg.id]: '' }));
                    }}
                    disabled={!(inputs[pkg.id] || '').trim()}
                    className="inline-flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-45 disabled:cursor-not-allowed text-zinc-950 font-semibold text-xs py-2 px-3.5 rounded-xl transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>Buy Now</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
