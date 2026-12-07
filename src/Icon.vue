<script setup lang="ts">
const paths: Record<string, string> = {
  arrow: 'M4 12h16m-7-7 7 7-7 7',
  spark: 'M10 3Q10 12 2 12Q10 12 10 21Q10 12 18 12Q10 12 10 3ZM19 2v6m-3-3h6',
  design: 'M3 4h18v6H3zM7 4v6m9-6v6M12 10v4m-2 0h4v6a2 2 0 0 1-4 0z',
  tick: 'M5 12l4 4L19 6',
  mail: 'M3 5h18v14H3zM3 6l9 7 9-7',
  phone: 'M4 3h5l2 5-3 2q2 4 6 6l2-3 5 2v5Q6 22 3 5z',
  pin: 'M20 10q0 5-8 12Q4 15 4 10a8 8 0 0 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  link: 'M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2',
  undo: 'M3 10h11a6 6 0 0 1 0 12h-3M8 5l-5 5 5 5',
  folder:
    'M2 6a2 2 0 0 1 2-2h5l3 3h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2zM2 10h20',
  target: 'M21 12a9 9 0 1 1-9-9m5 9a5 5 0 1 1-5-5m0 5 8-8m-3 3V4l3-2v3h3l-3 2z',
  plus: 'M5 12h14M12 5v14',
  pen: 'M15 5l4 4M4 16L17 3q1-1 2 0l2 2q1 1 0 2L8 20l-5 1z',
  upload: 'M12 16V3m-5 5 5-5 5 5M4 15v5h16v-5',
  download: 'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  more: 'M5 12h.1M12 12h.1M19 12h.1',
  eye: 'M2 12Q12 -4 22 12Q12 28 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  scan: 'M3 8V4h5m8 0h5v4M3 16v4h5m8 0h5v-4M8 12l3 3 5-6',
  expand: 'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6',
  close: 'M6 6l12 12M6 18 18 6',
  user: 'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21v-2q0-5 8-5t8 5v2',
  file: 'M5 3h10l4 4v14H5zM9 11h6m-6 4h6M14 3v5h5',
  bag: 'M3 7h18v13H3zM9 7V4h6v3M3 11q9 5 18 0M12 12v3',
  cap: 'M2 9l10-5 10 5-10 5zM6 11v6q6 5 12 0v-6M22 9v7',
  star: 'M12 2l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z',
  globe:
    'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20',
  check: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M7 12l3 3 7-7',
  warn: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 7v6m0 4h.1',
  chev: 'M6 9l6 6 6-6',
  save: 'M7 18H6a5 5 0 0 1-1-10 7 7 0 0 1 13-1 5 5 0 0 1 1 10M9 16l3 3 5-6',
}
defineProps<{ name: string }>()
</script>

<template>
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    :stroke-width="name === 'more' ? 4 : 1.8"
    stroke-linecap="round"
    stroke-linejoin="round"
  >
    <path :d="paths[name]" />
  </svg>
</template>
