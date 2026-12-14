import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Layers, Play, RotateCcw } from 'lucide-react';
import { api } from '../../api/client';
import { useApp } from '../../context/AppContext';
import type { OsiLayer } from '../../types';

const LAYER_COLORS = [
  'from-rose-500 to-pink-600',
  'from-orange-500 to-amber-600',
  'from-yellow-500 to-lime-600',
  'from-emerald-500 to-teal-600',
  'from-cyan-500 to-sky-600',
  'from-blue-500 to-indigo-600',
  'from-violet-500 to-purple-600',
];

export const OsiModelVisualizer: React.FC = () => {
  const { markModuleCompleted } = useApp();
  const [layers, setLayers] = useState<OsiLayer[]>([]);
  const [selectedLayer, setSelectedLayer] = useState<number>(7);
  const [animStep, setAnimStep] = useState<number>(-1); // 0..6 sender (L7->L1), 7..13 receiver (L1->L7)
  const [running, setRunning] = useState(false);
  const [sampleMessage, setSampleMessage] = useState('GET /dashboard HTTP/1.1');

  useEffect(() => {
    api
      .getOsiLayers()
      .then((res) => setLayers(res.layers))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!running) return;
    if (animStep >= 13) {
      const done = setTimeout(() => setRunning(false), 700);
      return () => clearTimeout(done);
    }
    const timer = setTimeout(() => {
      setAnimStep((prev) => prev + 1);
    }, 650);
    return () => clearTimeout(timer);
  }, [running, animStep]);

  const startEncapsulation = () => {
    setAnimStep(0);
    setRunning(true);
    markModuleCompleted('osi');
  };

  const resetAnim = () => {
    setRunning(false);
    setAnimStep(-1);
  };

  const activeLayerObj = layers.find((l) => l.layer === selectedLayer);

  const currentSenderLayer = animStep >= 0 && animStep <= 6 ? 7 - animStep : null;
  const currentReceiverLayer = animStep >= 7 && animStep <= 13 ? animStep - 6 : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Module 2: OSI 7-Layer Model Visualization
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Click any layer to learn its function, or animate how data encapsulates from Layer 7 down to Layer 1.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={sampleMessage}
            onChange={(e) => setSampleMessage(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-800"
            placeholder="Payload message"
          />
          <button
            type="button"
            onClick={startEncapsulation}
            className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-cyan-400"
          >
            <Play className="h-3.5 w-3.5" /> Animate Data Flow
          </button>
          <button
            type="button"
            onClick={resetAnim}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
        </div>
      </div>

      {/* Live Encapsulation Banner */}
      {animStep >= 0 && (
        <div className="rounded-2xl border border-cyan-500/40 bg-cyan-500/10 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-cyan-700 dark:text-cyan-300">
            <span>
              {animStep <= 6
                ? `SENDER ENCAPSULATION — Adding Layer ${7 - animStep} header`
                : `RECEIVER DE-ENCAPSULATION — Stripping Layer ${animStep - 6} header`}
            </span>
            <span>Step {animStep + 1} / 14</span>
          </div>
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5 font-mono text-xs">
            {animStep >= 5 && animStep <= 8 && (
              <span className="rounded bg-violet-600 px-2 py-1 text-white">L2 Eth Header</span>
            )}
            {animStep >= 4 && animStep <= 9 && (
              <span className="rounded bg-blue-600 px-2 py-1 text-white">L3 IP Header</span>
            )}
            {animStep >= 3 && animStep <= 10 && (
              <span className="rounded bg-emerald-600 px-2 py-1 text-white">L4 TCP Port 443</span>
            )}
            {animStep >= 1 && animStep <= 12 && (
              <span className="rounded bg-amber-600 px-2 py-1 text-white">L6 TLS Encrypted</span>
            )}
            <span className="rounded bg-slate-900 px-2.5 py-1 text-cyan-300 dark:bg-slate-800">
              {animStep === 6 || animStep === 7 ? '01001000 01010100 01010100 ... (Bits on Wire)' : `"${sampleMessage}"`}
            </span>
            {animStep >= 5 && animStep <= 8 && (
              <span className="rounded bg-violet-600 px-2 py-1 text-white">L2 FCS Trailer</span>
            )}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* 7-Layer Stack */}
        <div className="space-y-2.5 lg:col-span-5">
          {layers.map((layer, index) => {
            const isSelected = selectedLayer === layer.layer;
            const isSenderActive = currentSenderLayer === layer.layer;
            const isReceiverActive = currentReceiverLayer === layer.layer;
            return (
              <button
                key={layer.layer}
                type="button"
                onClick={() => {
                  setSelectedLayer(layer.layer);
                  markModuleCompleted('osi');
                }}
                className={`flex w-full items-center justify-between rounded-2xl border p-3.5 text-left transition-all ${
                  isSenderActive || isReceiverActive
                    ? 'border-cyan-400 bg-cyan-500/15 ring-2 ring-cyan-400/30 scale-[1.01]'
                    : isSelected
                    ? 'border-cyan-500 bg-white shadow-md dark:bg-slate-900'
                    : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${LAYER_COLORS[index]} text-sm font-extrabold text-white shadow-sm`}
                  >
                    L{layer.layer}
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white">{layer.name} Layer</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">PDU: {layer.pdu}</div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {isSenderActive && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-cyan-500 px-2 py-0.5 text-[10px] font-bold text-slate-950">
                      <ArrowDown className="h-3 w-3" /> Send
                    </span>
                  )}
                  {isReceiverActive && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500 px-2 py-0.5 text-[10px] font-bold text-slate-950">
                      <ArrowUp className="h-3 w-3" /> Recv
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Layer Deep-Dive Card */}
        <div className="lg:col-span-7">
          {activeLayerObj ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-3">
                <Layers className="h-6 w-6 text-cyan-500" />
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-cyan-600 dark:text-cyan-400">
                    Layer {activeLayerObj.layer} • PDU: {activeLayerObj.pdu}
                  </span>
                  <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                    {activeLayerObj.name} Layer
                  </h2>
                </div>
              </div>

              <div className="mt-5 space-y-5">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Core Function</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                    {activeLayerObj.function}
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/60">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Key Protocols</h4>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {activeLayerObj.protocols.map((p) => (
                        <span
                          key={p}
                          className="rounded-lg bg-cyan-500/15 px-2.5 py-1 text-xs font-semibold text-cyan-700 dark:text-cyan-300"
                        >
                          {p}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/60">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Devices & Tools</h4>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {activeLayerObj.devices.map((d) => (
                        <span
                          key={d}
                          className="rounded-lg bg-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-700 dark:text-slate-200"
                        >
                          {d}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                    Real-World Example
                  </h4>
                  <p className="mt-1 text-sm text-slate-800 dark:text-slate-100">
                    {activeLayerObj.real_world_example}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-950 p-4 text-xs">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Simulated Layer Header / Data Unit
                  </div>
                  <code className="mt-1.5 block font-mono text-cyan-400">
                    {activeLayerObj.encapsulation_header}
                  </code>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-400 dark:border-slate-800 dark:bg-slate-900">
              Loading OSI layers...
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
