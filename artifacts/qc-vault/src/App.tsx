import { useState } from 'react';

/**
 * The supplied functional QC Vault prototype is served as a self-contained
 * mobile-first app. Keeping it in an iframe avoids breaking its existing
 * localStorage data model while the React migration is completed.
 */
export default function App() {
  const [loaded, setLoaded] = useState(false);
  const src = `${import.meta.env.BASE_URL}qc-vault.html`;

  return (
    <main className="min-h-screen w-full bg-[#101014] text-white">
      {!loaded && (
        <div className="fixed inset-0 z-10 grid place-items-center bg-[#101014] text-center">
          <div>
            <div className="text-2xl font-extrabold tracking-tight">QC <span className="text-pink-400">VAULT</span></div>
            <p className="mt-2 text-sm text-zinc-400">Loading your workspace…</p>
          </div>
        </div>
      )}
      <iframe
        title="QC Vault product discovery and QC organiser"
        src={src}
        onLoad={() => setLoaded(true)}
        className="block h-[100dvh] min-h-screen w-full border-0 bg-[#101014]"
        allow="clipboard-read; clipboard-write"
      />
    </main>
  );
}
