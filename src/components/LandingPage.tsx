import React from 'react';
import {
  Layers,
  ShieldCheck,
  Zap,
  Monitor,
  ArrowRight,
  Cpu,
  Sparkles,
  Box,
  FileCode,
  Smartphone,
  Wand2,
  FolderKanban,
} from 'lucide-react';
import { GithubIcon } from './GithubIcon';

interface LandingPageProps {
  onLaunchStudio: () => void;
  onOpenDataset: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onLaunchStudio, onOpenDataset }) => {
  return (
    <div className="min-h-[100dvh] bg-[#070a13] text-slate-100 flex flex-col font-sans">
      {/* Navbar */}
      <header className="sticky top-0 z-40 backdrop-blur-xl bg-[#070a13]/85 border-b border-slate-800/80 px-4 sm:px-6 py-3.5 w-full">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-purple-500 flex items-center justify-center shadow-lg shadow-blue-500/25 shrink-0">
              <Layers className="w-5 h-5 text-white stroke-[2.5]" />
            </div>
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-lg sm:text-xl font-extrabold tracking-tight text-white">
                Labely
              </span>
              <span className="hidden xs:inline-block text-[11px] font-mono px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20 font-semibold">
                Open Source
              </span>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-7 text-sm text-slate-300 font-medium">
            <a href="#features" className="hover:text-blue-400 transition-colors">
              Features
            </a>
            <a href="#mobile" className="hover:text-blue-400 transition-colors">
              Mobile
            </a>
            <a href="#comparison" className="hover:text-blue-400 transition-colors">
              Compare
            </a>
            <a href="#faq" className="hover:text-blue-400 transition-colors">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href="https://github.com/zorthana/labely"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-700/80 bg-slate-900/60 hover:bg-slate-800 text-xs font-medium text-slate-200 transition-all"
            >
              <GithubIcon className="w-4 h-4" />
              <span>GitHub</span>
            </a>
            <button
              type="button"
              onClick={onOpenDataset}
              className="hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold border border-slate-700"
            >
              <FolderKanban className="w-3.5 h-3.5 text-blue-400" />
              <span>Dataset</span>
            </button>
            <button
              type="button"
              onClick={onLaunchStudio}
              className="flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-lg shadow-blue-600/30 transition-all"
            >
              <span>Open Studio</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col">
      {/* Hero Section */}
      <section className="relative pt-12 sm:pt-20 pb-16 px-4 sm:px-6 max-w-6xl mx-auto flex flex-col items-center text-center">
        <div className="absolute top-12 left-1/2 -translate-x-1/2 w-[min(90vw,600px)] h-[260px] bg-blue-600/15 blur-[110px] rounded-full pointer-events-none" />

        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-900/80 border border-slate-700/80 text-xs font-medium text-slate-300 mb-6">
          <Sparkles className="w-3.5 h-3.5 text-blue-400 shrink-0" />
          <span>Roboflow-Grade Annotation • Desktop, Mobile & Offline Web</span>
        </div>

        <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white max-w-4xl leading-[1.12] mb-5">
          Professional Computer Vision{' '}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-indigo-300 to-purple-400">
            Annotation Studio
          </span>
        </h1>

        <p className="text-sm sm:text-lg text-slate-400 max-w-2xl leading-relaxed mb-8">
          Zero-setup, 100% private dataset curation and labeling. Draw Bounding Boxes, Polygons,
          Freehand Lasso masks, Oriented Boxes (OBB), and Keypoints with real client-side Smart
          Wand segmentation, edge-snapping, and native mobile pinch-to-zoom + precision loupe.
        </p>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto mb-12">
          <button
            type="button"
            onClick={onLaunchStudio}
            className="flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-semibold text-sm shadow-xl shadow-blue-600/30 transition-all"
          >
            <Layers className="w-4 h-4" />
            <span>Launch Annotate Studio</span>
          </button>
          <button
            type="button"
            onClick={onOpenDataset}
            className="flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-100 border border-slate-700/80 font-semibold text-sm transition-all"
          >
            <FolderKanban className="w-4 h-4 text-blue-400" />
            <span>Open Dataset Hub</span>
          </button>
        </div>

        {/* Studio Capabilities Preview Card */}
        <div className="w-full max-w-5xl rounded-2xl border border-slate-800 bg-[#0b101d] p-4 sm:p-6 shadow-2xl text-left">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-4 border-b border-slate-800/80">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500/80" />
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80" />
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
              <span className="ml-2 text-xs font-mono text-slate-400">labely://studio/workspace</span>
            </div>
            <div className="flex flex-wrap gap-1.5 text-[11px] font-mono">
              <span className="px-2 py-0.5 rounded bg-blue-500/10 text-blue-300 border border-blue-500/20">
                YOLOv8 / v11
              </span>
              <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
                COCO JSON
              </span>
              <span className="px-2 py-0.5 rounded bg-purple-500/10 text-purple-300 border border-purple-500/20">
                Pascal VOC
              </span>
              <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/20">
                Labelme
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2">
              <Wand2 className="w-5 h-5 text-purple-400" />
              <h3 className="text-sm font-bold text-white">Smart Wand & Edge Snap</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Click any object to extract an edge-aware simplified polygon contour with live
                tolerance tuning, or auto-snap boxes to Sobel boundaries.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2">
              <Smartphone className="w-5 h-5 text-blue-400" />
              <h3 className="text-sm font-bold text-white">Built for Phones & Tablets</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Two-finger pinch-zoom & pan, 2.2× touch precision magnifier loupe above your
                finger, swipeable inspector drawer, and floating touch controls.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2">
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
              <h3 className="text-sm font-bold text-white">100% Client-Side Privacy</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Images stay in your browser IndexedDB or Electron app. Optional custom inference
                endpoint support if you run your own YOLO/SAM server.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Matrix */}
      <section id="features" className="py-12 px-4 sm:px-6 max-w-6xl mx-auto w-full border-t border-slate-800/80">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <h2 className="text-2xl sm:text-3xl font-bold text-white mb-2">
            Everything Expected in a Modern Labeling Suite
          </h2>
          <p className="text-xs sm:text-sm text-slate-400">
            Designed around fast dataset iteration—from raw upload and triage to clean model-ready exports.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            {
              icon: Box,
              title: 'Full Geometry Editing',
              desc: '8-handle box resize, polygon vertex drag, edge midpoint vertex insertion, OBB corner resize & rotation stalk, and Box ↔ Polygon conversion.',
            },
            {
              icon: FolderKanban,
              title: 'Dataset Hub & Splits',
              desc: 'Filter by Unlabeled, Annotated, Reviewed, or Null. Batch-assign Train/Val/Test splits or auto-split 70/20/10 in one click.',
            },
            {
              icon: Zap,
              title: 'Roboflow-Style Speed Tools',
              desc: '2-Click bounding boxes, Repeat Previous Frame annotations, Ctrl+D duplicate, Brightness/Contrast filters, and Focus Selected mode.',
            },
            {
              icon: Cpu,
              title: 'Client Saliency + Custom API',
              desc: 'Built-in Sobel + color saliency connected-component detector with NMS, plus optional custom HTTP endpoint (Roboflow/FastAPI).',
            },
            {
              icon: Monitor,
              title: 'Web, Desktop & Docker',
              desc: 'Run directly in Chrome/Safari on phone or laptop, build native Electron apps for Mac/Win/Linux, or self-host via Docker.',
            },
            {
              icon: FileCode,
              title: 'Lossless Multi-Format Export',
              desc: 'Export ZIP archives for YOLOv8/v11 (+ data.yaml), COCO JSON (with keypoints & segmentation), Pascal VOC XML, Labelme, CSV, and Project Backup.',
            },
          ].map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="p-5 rounded-2xl bg-[#0b101d] border border-slate-800 space-y-2.5"
              >
                <div className="w-9 h-9 rounded-xl bg-blue-600/15 text-blue-400 flex items-center justify-center">
                  <Icon className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-white">{f.title}</h3>
                <p className="text-xs text-slate-400 leading-relaxed">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Mobile & Formats Quick Section */}
      <section id="mobile" className="py-12 px-4 sm:px-6 max-w-6xl mx-auto w-full border-t border-slate-800/80">
        <div id="formats" className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="p-6 rounded-2xl bg-[#0b101d] border border-slate-800 space-y-3">
            <div className="flex items-center gap-2 text-blue-400 text-xs font-mono uppercase">
              <Smartphone className="w-4 h-4" />
              Mobile Touch Workflow
            </div>
            <h3 className="text-lg font-bold text-white">Annotate Anywhere on Phone or Tablet</h3>
            <ul className="space-y-2 text-xs text-slate-300 leading-relaxed">
              <li>• Two-finger pinch to zoom and two-finger drag to pan smoothly.</li>
              <li>• Live 2.2× Touch Magnifier Loupe so your fingertip never hides box corners or polygon vertices.</li>
              <li>• Swipeable Inspector drawer for Classes, Layers, Splits, and Tags.</li>
              <li>• Dedicated floating Finish / Undo Point controls for Polygon & Polyline drawing.</li>
            </ul>
          </div>

          <div id="quickstart" className="p-6 rounded-2xl bg-[#0b101d] border border-slate-800 space-y-3">
            <div className="flex items-center gap-2 text-emerald-400 text-xs font-mono uppercase">
              <FileCode className="w-4 h-4" />
              Ultralytics YOLO Quickstart
            </div>
            <h3 className="text-lg font-bold text-white">Train Immediately After Export</h3>
            <pre className="bg-slate-950 p-3.5 rounded-xl text-[11px] font-mono text-slate-300 overflow-x-auto border border-slate-800 leading-relaxed">
              <code>{`# unzip labely_yolo_dataset.zip -d ./dataset
from ultralytics import YOLO

model = YOLO("yolo11n.pt")
model.train(data="./dataset/data.yaml", epochs=50, imgsz=640)`}</code>
            </pre>
          </div>
        </div>
      </section>

      {/* Comparison & FAQ Sections (SEO / AEO / GEO) */}
      <section
        id="comparison"
        className="py-12 px-4 sm:px-6 max-w-6xl mx-auto w-full border-t border-slate-800/80 space-y-6"
      >
        <div className="text-center max-w-2xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-bold text-white mb-2">
            How Labely Compares to Cloud & Legacy Tools
          </h2>
          <p className="text-xs sm:text-sm text-slate-400">
            Zero cloud lock-in, full offline privacy, and native phone + desktop support out of the box.
          </p>
        </div>

        <div
          tabIndex={0}
          role="region"
          aria-labelledby="comparison-caption"
          className="LabelyTable-wrap rounded-2xl border border-slate-800 bg-[#0b101d]"
        >
          <table className="LabelyTable text-left text-xs">
            <caption id="comparison-caption" className="sr-only">
              Comparison of Labely against Roboflow and CVAT or Labelme
            </caption>
            <thead className="bg-slate-900/95 text-slate-300 border-b border-slate-800">
              <tr>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Capability
                </th>
                <th scope="col" className="px-4 py-3 font-semibold text-blue-400">
                  Labely (Open Source)
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Roboflow (Cloud SaaS)
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  CVAT / Labelme
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 text-slate-300">
              {[
                [
                  'Setup & Deployment',
                  'Instant Web URL, Electron Desktop, or 1-file Docker',
                  'Cloud account required',
                  '8-container Docker stack or PyQt/Python install',
                ],
                [
                  'Data Privacy',
                  '100% client-side IndexedDB; images never leave device',
                  'Images uploaded to external cloud servers',
                  'Local / Self-hosted server',
                ],
                [
                  'Mobile Phone UX',
                  'Pinch-zoom, 2-finger pan, 2.2x Touch Loupe, swipe drawer',
                  'Desktop-centric UI',
                  'Not mobile-friendly',
                ],
                [
                  'Shapes & Smart Tools',
                  'Box, Polygon, Lasso, Smart Wand, OBB, Keypoint, Polyline',
                  'Box, Polygon, Smart Polygon (paid tiers)',
                  'Vary by tool; OBB missing in Labelme',
                ],
                [
                  'Pricing & Limits',
                  'MIT Free forever, unlimited images & classes',
                  'Free tier capped; paid plans $250+/mo',
                  'Open source / Paid cloud tiers',
                ],
              ].map(([cap, labelyCol, roboCol, legacyCol]) => (
                <tr key={cap} className="hover:bg-slate-900/40">
                  <th scope="row" className="px-4 py-3 font-semibold text-white">
                    {cap}
                  </th>
                  <td className="px-4 py-3 text-emerald-300 font-medium">{labelyCol}</td>
                  <td className="px-4 py-3 text-slate-400">{roboCol}</td>
                  <td className="px-4 py-3 text-slate-400">{legacyCol}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section
        id="faq"
        className="py-12 px-4 sm:px-6 max-w-4xl mx-auto w-full border-t border-slate-800/80 space-y-5"
      >
        <div className="text-center">
          <h2 className="text-2xl sm:text-3xl font-bold text-white mb-2">
            Frequently Asked Questions
          </h2>
          <p className="text-xs sm:text-sm text-slate-400">
            Clear answers about privacy, mobile phone labeling, and YOLO/COCO export compatibility.
          </p>
        </div>

        <div className="space-y-3">
          {[
            {
              q: 'What is Labely and how does it compare to Roboflow or CVAT?',
              a: 'Labely is a free, MIT open-source computer vision annotation studio that runs 100% locally in your browser or desktop app. Unlike cloud tools, Labely never uploads your proprietary images to third-party servers and imposes zero dataset caps, while avoiding CVAT’s multi-container backend setup.',
            },
            {
              q: 'Does Labely work on mobile phones and tablets?',
              a: 'Yes. Labely supports native two-finger pinch-to-zoom, two-finger panning, a live 2.2x Touch Precision Magnifier Loupe above your finger, a swipeable inspector drawer, and floating Finish / Undo Point controls on iOS and Android browsers.',
            },
            {
              q: 'What annotation shapes and export formats are supported?',
              a: 'Labely supports Bounding Boxes, Polygons, Freehand Lasso, Smart Wand auto-segmentation, Oriented Bounding Boxes (OBB), Keypoints, and Polylines. Export 1-click ZIP packages for YOLOv5/v8/v11 (with data.yaml), MS COCO JSON, Pascal VOC XML, Labelme JSON, CSV, and Labely Project backups.',
            },
            {
              q: 'Are my images uploaded to any server?',
              a: 'No. Rendering, Smart Wand segmentation, client-side saliency detection, IndexedDB storage, and ZIP exports execute completely on your device. You can optionally connect your own local YOLO/FastAPI inference URL inside Auto-AI if desired.',
            },
          ].map((item) => (
            <details
              key={item.q}
              className="group rounded-2xl bg-[#0b101d] border border-slate-800 p-4 open:border-blue-500/40"
            >
              <summary className="cursor-pointer list-none flex items-center justify-between gap-3 text-sm font-semibold text-white">
                <span>{item.q}</span>
                <span className="text-blue-400 font-mono text-base shrink-0 group-open:rotate-45 transition-transform">
                  +
                </span>
              </summary>
              <p className="mt-2.5 text-xs sm:text-sm text-slate-400 leading-relaxed">{item.a}</p>
            </details>
          ))}
        </div>
      </section>
      </main>

      {/* Footer */}
      <footer className="mt-auto border-t border-slate-800/80 bg-[#060810] py-8 px-4 sm:px-6 pb-safe">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 rounded-lg bg-blue-600 flex items-center justify-center text-white">
              <Layers className="w-3.5 h-3.5" />
            </div>
            <span className="font-bold text-white">Labely</span>
            <span>• Open Source Annotation Studio</span>
          </div>

          <div className="flex items-center gap-5">
            <button type="button" onClick={onOpenDataset} className="hover:text-white">
              Dataset Hub
            </button>
            <button type="button" onClick={onLaunchStudio} className="hover:text-white">
              Studio
            </button>
            <a
              href="https://github.com/zorthana/labely"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white"
            >
              GitHub
            </a>
            <a
              href="https://opensource.org/licenses/MIT"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white"
            >
              MIT License
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};
