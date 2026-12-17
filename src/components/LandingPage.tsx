import React from 'react';
import {
  Layers,
  ArrowRight,
  FolderKanban,
  Smartphone,
  FileCode,
  Check,
} from 'lucide-react';
import { GithubIcon } from './GithubIcon';

interface LandingPageProps {
  onLaunchStudio: () => void;
  onOpenDataset: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onLaunchStudio, onOpenDataset }) => {
  return (
    <div className="min-h-[100dvh] bg-[#09090b] text-zinc-100 flex flex-col font-sans">
      {/* Navbar */}
      <header className="sticky top-0 z-40 backdrop-blur-md bg-[#09090b]/90 border-b border-zinc-800/90 px-4 sm:px-6 py-3 w-full">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-md bg-blue-600 flex items-center justify-center shrink-0">
              <Layers className="w-4 h-4 text-white stroke-[2.2]" />
            </div>
            <span className="text-base font-bold tracking-tight text-white">Labely</span>
            <span className="hidden xs:inline-block text-[11px] font-mono text-zinc-500">
              MIT · v2.0
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-xs text-zinc-400 font-medium">
            <a href="#capabilities" className="hover:text-zinc-100 transition-colors">
              Capabilities
            </a>
            <a href="#mobile" className="hover:text-zinc-100 transition-colors">
              Mobile
            </a>
            <a href="#comparison" className="hover:text-zinc-100 transition-colors">
              Compare
            </a>
            <a href="#faq" className="hover:text-zinc-100 transition-colors">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href="https://github.com/Labely-org/labely"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 text-xs font-medium text-zinc-200"
            >
              <GithubIcon className="w-3.5 h-3.5" />
              <span>GitHub</span>
            </a>
            <button
              type="button"
              onClick={onOpenDataset}
              className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-zinc-900 hover:bg-zinc-800 text-zinc-200 text-xs font-medium border border-zinc-800"
            >
              <FolderKanban className="w-3.5 h-3.5 text-zinc-400" />
              <span>Dataset</span>
            </button>
            <button
              type="button"
              onClick={onLaunchStudio}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium transition-colors"
            >
              <span>Open Studio</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 flex flex-col">
        {/* Asymmetric Hero */}
        <section className="py-12 sm:py-20 px-4 sm:px-6 max-w-6xl mx-auto w-full">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <div className="lg:col-span-6 space-y-5 text-left">
              <div className="inline-flex items-center gap-2 text-xs font-mono text-zinc-400 border border-zinc-800 bg-zinc-900/60 px-2.5 py-1 rounded-md">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                Client-side · Zero cloud upload · Desktop & Phone
              </div>

              <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-white leading-[1.1]">
                Image annotation without the setup or cloud lock-in.
              </h1>

              <p className="text-sm sm:text-base text-zinc-400 leading-relaxed max-w-xl">
                Label bounding boxes, polygons, freehand masks, oriented bounding boxes (OBB), and
                keypoints directly in your browser. Data stays in IndexedDB on your device and
                exports directly to YOLOv8/v11, COCO, Pascal VOC, or Labelme.
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={onLaunchStudio}
                  className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white font-medium text-sm transition-colors"
                >
                  <span>Launch Studio</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onOpenDataset}
                  className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-md bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-800 font-medium text-sm transition-colors"
                >
                  <FolderKanban className="w-4 h-4 text-zinc-400" />
                  <span>Browse Dataset Hub</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-2 text-xs font-mono text-zinc-500">
                <span>YOLOv5 / v8 / v11</span>
                <span>·</span>
                <span>COCO JSON</span>
                <span>·</span>
                <span>Pascal VOC</span>
                <span>·</span>
                <span>Labelme</span>
                <span>·</span>
                <span>CSV</span>
              </div>
            </div>

            {/* Technical Canvas Wireframe Preview */}
            <div className="lg:col-span-6">
              <div
                onClick={onLaunchStudio}
                className="cursor-pointer rounded-xl border border-zinc-800 bg-[#0e0e11] overflow-hidden shadow-2xl group"
              >
                <div className="flex items-center justify-between px-3.5 py-2 border-b border-zinc-800 bg-[#121216] text-[11px] font-mono text-zinc-400">
                  <span>urban_traffic_01.png · 960×600</span>
                  <span className="text-blue-400 group-hover:underline">Open in Studio →</span>
                </div>
                <div className="relative aspect-[16/10] bg-[#09090b] p-4 flex items-center justify-center overflow-hidden">
                  <svg
                    viewBox="0 0 640 400"
                    className="w-full h-full rounded border border-zinc-800/80 bg-[#111318]"
                    aria-hidden="true"
                  >
                    <defs>
                      <pattern id="previewGrid" width="32" height="32" patternUnits="userSpaceOnUse">
                        <path
                          d="M 32 0 L 0 0 0 32"
                          fill="none"
                          stroke="rgba(255,255,255,0.03)"
                          strokeWidth="1"
                        />
                      </pattern>
                    </defs>
                    <rect width="640" height="400" fill="url(#previewGrid)" />
                    {/* Road / silhouettes */}
                    <polygon points="100,400 265,210 375,210 540,400" fill="#181b22" />
                    <line
                      x1="320"
                      y1="215"
                      x2="320"
                      y2="395"
                      stroke="#eab308"
                      strokeWidth="2.5"
                      strokeDasharray="14,12"
                    />
                    <rect x="255" y="250" width="110" height="72" rx="6" fill="#1e3a5f" />
                    <rect x="115" y="280" width="84" height="58" rx="5" fill="#3f1d28" />
                    <polygon points="440,150 530,150 530,240 440,240" fill="#1b2430" />

                    {/* Annotated Rect */}
                    <rect
                      x="248"
                      y="243"
                      width="124"
                      height="86"
                      fill="rgba(59,130,246,0.18)"
                      stroke="#3b82f6"
                      strokeWidth="2"
                    />
                    <rect x="248" y="225" width="54" height="18" rx="2" fill="#3b82f6" />
                    <text x="253" y="237" fill="#fff" fontSize="10" fontFamily="monospace">
                      Car 0.94
                    </text>

                    {/* Annotated OBB with rotation stalk */}
                    <g transform="translate(157, 309) rotate(-14)">
                      <rect
                        x="-48"
                        y="-34"
                        width="96"
                        height="68"
                        fill="rgba(16,185,129,0.16)"
                        stroke="#10b981"
                        strokeWidth="2"
                      />
                      <line x1="0" y1="-34" x2="0" y2="-52" stroke="#10b981" strokeWidth="1.5" />
                      <circle cx="0" cy="-52" r="4" fill="#fff" stroke="#10b981" strokeWidth="1.5" />
                    </g>

                    {/* Annotated Polygon */}
                    <polygon
                      points="440,150 530,150 530,240 440,240"
                      fill="rgba(245,158,11,0.15)"
                      stroke="#f59e0b"
                      strokeWidth="2"
                    />
                    {[
                      [440, 150],
                      [530, 150],
                      [530, 240],
                      [440, 240],
                    ].map(([cx, cy], idx) => (
                      <circle
                        key={idx}
                        cx={cx}
                        cy={cy}
                        r="3.5"
                        fill="#fff"
                        stroke="#f59e0b"
                        strokeWidth="1.5"
                      />
                    ))}
                  </svg>
                </div>
                <div className="px-3.5 py-2 border-t border-zinc-800 bg-[#121216] flex items-center justify-between text-[11px] font-mono text-zinc-500">
                  <span>Tools: Box (B) · Poly (P) · Wand (W) · OBB (O)</span>
                  <span>Pinch-to-zoom ready</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Core Capabilities — Clean Hairline Grid */}
        <section
          id="capabilities"
          className="py-12 px-4 sm:px-6 max-w-6xl mx-auto w-full border-t border-zinc-800/80"
        >
          <div className="mb-8">
            <h2 className="text-xl sm:text-2xl font-bold text-white">
              Built for Fast Dataset Iteration
            </h2>
            <p className="text-xs sm:text-sm text-zinc-400 mt-1">
              Full geometry editing, project-level triage, and standard ML exports in one local app.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 border border-zinc-800 rounded-xl overflow-hidden divide-y md:divide-y-0 md:divide-x divide-zinc-800 bg-[#0e0e11]">
            <div className="p-5 space-y-2.5">
              <div className="text-xs font-mono text-blue-400 uppercase">01 · Geometry Engine</div>
              <h3 className="text-sm font-semibold text-white">
                Boxes, Polygons, OBB & Keypoints
              </h3>
              <ul className="space-y-1.5 text-xs text-zinc-400">
                <li className="flex items-start gap-2">
                  <Check className="w-3.5 h-3.5 text-zinc-500 shrink-0 mt-0.5" />
                  <span>8-handle rect resize, 2-click box mode, and Sobel edge-snapping</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-3.5 h-3.5 text-zinc-500 shrink-0 mt-0.5" />
                  <span>Vertex dragging, edge-midpoint insertion, and Freehand Lasso</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-3.5 h-3.5 text-zinc-500 shrink-0 mt-0.5" />
                  <span>OBB local corner resize, rotation stalk, and Q/E shortcuts</span>
                </li>
              </ul>
            </div>

            <div className="p-5 space-y-2.5">
              <div className="text-xs font-mono text-blue-400 uppercase">02 · Smart CV Assist</div>
              <h3 className="text-sm font-semibold text-white">
                Client-Side Segmentation & Proposals
              </h3>
              <ul className="space-y-1.5 text-xs text-zinc-400">
                <li className="flex items-start gap-2">
                  <Check className="w-3.5 h-3.5 text-zinc-500 shrink-0 mt-0.5" />
                  <span>Smart Wand flood-fill + Moore-Neighbor contour tracing to polygon</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-3.5 h-3.5 text-zinc-500 shrink-0 mt-0.5" />
                  <span>Saliency + Sobel connected-component detection with NMS</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-3.5 h-3.5 text-zinc-500 shrink-0 mt-0.5" />
                  <span>Optional custom HTTP inference endpoint (FastAPI / Roboflow)</span>
                </li>
              </ul>
            </div>

            <div className="p-5 space-y-2.5">
              <div className="text-xs font-mono text-blue-400 uppercase">03 · Dataset Workflow</div>
              <h3 className="text-sm font-semibold text-white">
                Triage, Review & Multi-Format Export
              </h3>
              <ul className="space-y-1.5 text-xs text-zinc-400">
                <li className="flex items-start gap-2">
                  <Check className="w-3.5 h-3.5 text-zinc-500 shrink-0 mt-0.5" />
                  <span>Dataset Hub for Train/Val/Test splits, Reviewed & Null statuses</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-3.5 h-3.5 text-zinc-500 shrink-0 mt-0.5" />
                  <span>Repeat previous frame annotations (`Ctrl+Shift+R`) & class analytics</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-3.5 h-3.5 text-zinc-500 shrink-0 mt-0.5" />
                  <span>Export ZIPs for YOLO, COCO, VOC XML, Labelme, CSV & Backup</span>
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* Mobile & Quickstart */}
        <section
          id="mobile"
          className="py-12 px-4 sm:px-6 max-w-6xl mx-auto w-full border-t border-zinc-800/80"
        >
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="p-5 rounded-xl bg-[#0e0e11] border border-zinc-800 space-y-3">
              <div className="flex items-center gap-2 text-xs font-mono text-zinc-400 uppercase">
                <Smartphone className="w-3.5 h-3.5 text-blue-400" />
                Phone & Tablet Annotation
              </div>
              <h3 className="text-base font-semibold text-white">
                Usable on small touchscreens, not desktop-only
              </h3>
              <ul className="space-y-1.5 text-xs text-zinc-400 leading-relaxed">
                <li>• Two-finger pinch to zoom and two-finger drag to pan across the image.</li>
                <li>
                  • Live 2.2× Touch Magnifier Loupe in the opposite corner so your finger never
                  blocks box corners or polygon vertices.
                </li>
                <li>
                  • Swipeable inspector drawer for classes/layers and floating Finish / Undo Point
                  buttons for polygons and polylines.
                </li>
              </ul>
            </div>

            <div className="p-5 rounded-xl bg-[#0e0e11] border border-zinc-800 space-y-3">
              <div className="flex items-center gap-2 text-xs font-mono text-zinc-400 uppercase">
                <FileCode className="w-3.5 h-3.5 text-emerald-400" />
                Ultralytics YOLO Quickstart
              </div>
              <h3 className="text-base font-semibold text-white">
                Export and train immediately
              </h3>
              <pre className="bg-[#09090b] p-3.5 rounded-lg text-[11px] font-mono text-zinc-300 overflow-x-auto border border-zinc-800 leading-relaxed">
                <code>{`# unzip labely_yolo_dataset.zip -d ./dataset
from ultralytics import YOLO

model = YOLO("yolo11n.pt")
model.train(data="./dataset/data.yaml", epochs=50, imgsz=640)`}</code>
              </pre>
            </div>
          </div>
        </section>

        {/* Responsive Comparison Table */}
        <section
          id="comparison"
          className="py-12 px-4 sm:px-6 max-w-6xl mx-auto w-full border-t border-zinc-800/80 space-y-5"
        >
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-white">
              Comparison with Cloud & Legacy Tools
            </h2>
            <p className="text-xs sm:text-sm text-zinc-400 mt-1">
              Side-by-side breakdown of setup, privacy, mobile support, and licensing.
            </p>
          </div>

          <div
            tabIndex={0}
            role="region"
            aria-labelledby="comparison-caption"
            className="LabelyTable-wrap rounded-xl border border-zinc-800 bg-[#0e0e11]"
          >
            <table className="LabelyTable text-left text-xs">
              <caption id="comparison-caption" className="sr-only">
                Comparison of Labely against Roboflow and CVAT or Labelme
              </caption>
              <thead className="bg-[#141418] text-zinc-300 border-b border-zinc-800">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Capability
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold text-blue-400">
                    Labely (MIT)
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Roboflow
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    CVAT / Labelme
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/80 text-zinc-300">
                {[
                  [
                    'Setup & Runtime',
                    'Static web app, Electron desktop, or 1-container Docker',
                    'Cloud account required',
                    'Multi-container Docker stack or PyQt/Python install',
                  ],
                  [
                    'Data Privacy',
                    '100% client-side IndexedDB; images stay on device',
                    'Uploaded to third-party servers',
                    'Local or self-hosted server',
                  ],
                  [
                    'Mobile Touch UX',
                    'Pinch-zoom, 2-finger pan, 2.2x loupe, swipe drawer',
                    'Desktop-oriented UI',
                    'Desktop-only',
                  ],
                  [
                    'Geometry & Smart Tools',
                    'Box, Polygon, Lasso, Smart Wand, OBB, Keypoint, Polyline',
                    'Box, Polygon, Smart Polygon (paid tiers)',
                    'Varies by tool; OBB missing in Labelme',
                  ],
                  [
                    'Limits & Pricing',
                    'Free & open source, no image or class caps',
                    'Free tier capped; paid plans $250+/mo',
                    'Open source / paid cloud',
                  ],
                ].map(([cap, labelyCol, roboCol, legacyCol]) => (
                  <tr key={cap} className="hover:bg-zinc-900/40">
                    <th scope="row" className="px-4 py-3 font-medium text-white">
                      {cap}
                    </th>
                    <td className="px-4 py-3 text-zinc-100">{labelyCol}</td>
                    <td className="px-4 py-3 text-zinc-400">{roboCol}</td>
                    <td className="px-4 py-3 text-zinc-400">{legacyCol}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* FAQ */}
        <section
          id="faq"
          className="py-12 px-4 sm:px-6 max-w-4xl mx-auto w-full border-t border-zinc-800/80 space-y-4"
        >
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-white">FAQ</h2>
          </div>

          <div className="divide-y divide-zinc-800 border border-zinc-800 rounded-xl bg-[#0e0e11]">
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
                a: 'No. Rendering, Smart Wand segmentation, client-side saliency detection, IndexedDB storage, and ZIP exports execute completely on your device. You can optionally connect your own local YOLO/FastAPI inference URL inside Auto-Detect if desired.',
              },
            ].map((item) => (
              <details key={item.q} className="group p-4">
                <summary className="cursor-pointer list-none flex items-center justify-between gap-3 text-sm font-medium text-white">
                  <span>{item.q}</span>
                  <span className="text-zinc-400 font-mono text-base shrink-0 group-open:rotate-45 transition-transform">
                    +
                  </span>
                </summary>
                <p className="mt-2 text-xs sm:text-sm text-zinc-400 leading-relaxed">{item.a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="mt-auto border-t border-zinc-800 bg-[#09090b] py-7 px-4 sm:px-6 pb-safe">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-zinc-200">Labely</span>
            <span>· Open Source Annotation Studio</span>
          </div>

          <div className="flex items-center gap-5">
            <button type="button" onClick={onOpenDataset} className="hover:text-zinc-200">
              Dataset Hub
            </button>
            <button type="button" onClick={onLaunchStudio} className="hover:text-zinc-200">
              Studio
            </button>
            <a
              href="https://github.com/Labely-org/labely"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-zinc-200"
            >
              GitHub
            </a>
            <a
              href="https://opensource.org/licenses/MIT"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-zinc-200"
            >
              MIT License
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};
