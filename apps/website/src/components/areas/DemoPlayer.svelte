<script lang="ts">
/**
 * The live demo: one island per area landing (client:visible). It shows the
 * server-rendered preview (its children) until Start, then frames the real
 * Protoyard player with the blueprint in a share link. One view at a time:
 * the preview hides once the player frame has loaded, and focus moves to it.
 * No motion: the swap is instant whatever the reduced-motion setting.
 */
import { onMount, type Snippet } from 'svelte';
import { Button } from 'texuli/button';

interface Props {
  /** Player URL with the `#bp=` share fragment (built at build time). */
  src: string;
  /** Accessible name of the frame. */
  title: string;
  children?: Snippet;
}

const { src, title, children }: Props = $props();

let phase = $state<'idle' | 'starting' | 'live'>('idle');
let hydrated = $state(false);
let frame = $state<HTMLIFrameElement>();

onMount(() => {
  hydrated = true;
});

function start(): void {
  if (phase !== 'idle') return;
  phase = 'starting';
}

function onFrameLoad(): void {
  phase = 'live';
  // The preview (and the Start button that had focus) is gone: focus the player.
  queueMicrotask(() => frame?.focus());
}

const status = $derived(
  phase === 'starting'
    ? 'Starting the player…'
    : phase === 'live'
      ? 'The demo is running in the frame below.'
      : ''
);
</script>

<div class="relative h-full w-full" data-demo data-demo-state={phase}>
  <div class="relative h-full w-full" data-demo-preview hidden={phase === 'live'}>
    {@render children?.()}
    <div class="absolute inset-x-0 bottom-0 flex justify-center p-4">
      <Button
        size="lg"
        class="min-h-11 shadow-md"
        disabled={!hydrated || phase !== 'idle'}
        loading={phase === 'starting'}
        loadingLabel="Starting the demo"
        data-demo-start
        onclick={start}
      >
        {phase === 'starting' ? 'Starting…' : 'Start demo'}
      </Button>
    </div>
  </div>
  {#if phase !== 'idle'}
    <!--
      A trusted first-party frame: the same-origin player with a share link
      built at build time from a repository blueprint. With allow-scripts and
      allow-same-origin the sandbox does not isolate it from this page, so the
      src must never come from the URL or user input. The player needs scripts
      and origin storage (IndexedDB, a module worker); forms run in page and
      doc blocks.
    -->
    <iframe
      bind:this={frame}
      {src}
      {title}
      class={phase === 'live'
        ? 'absolute inset-0 h-full w-full border-0 bg-surface'
        : 'pointer-events-none absolute inset-0 h-full w-full border-0 opacity-0'}
      sandbox="allow-scripts allow-same-origin allow-forms"
      allow="fullscreen"
      referrerpolicy="no-referrer"
      tabindex={phase === 'live' ? 0 : -1}
      aria-hidden={phase === 'live' ? undefined : 'true'}
      data-demo-live
      onload={onFrameLoad}
    ></iframe>
  {/if}
  <p class="sr-only" role="status" aria-live="polite">{status}</p>
</div>
