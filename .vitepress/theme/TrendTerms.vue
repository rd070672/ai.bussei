<script setup>
import { computed, nextTick, onBeforeUnmount, ref } from 'vue'
import { useData } from 'vitepress'
import terms from './trend-terms.json'

const props = defineProps({ topics: { type: Array, required: true } })
const keyword = defineModel({ type: String, required: true })
const { page } = useData()
const names = Object.fromEntries(terms)
const label = term => page.value.relativePath.startsWith('en/') ? term : names[term] || term
const rows = computed(() => Math.ceil(props.topics.length / 2))
const trigger = ref(null), menu = ref(null), open = ref(false)
const active = ref(0)

function outside(event) {
  if (!trigger.value?.parentElement.contains(event.target)) close()
}
function close(restore = false) {
  open.value = false
  document.removeEventListener('pointerdown', outside)
  if (restore) trigger.value.focus({ preventScroll: true })
}
onBeforeUnmount(() => document.removeEventListener('pointerdown', outside))

async function show() {
  if (!props.topics.length) return
  active.value = Math.max(0, props.topics.indexOf(keyword.value))
  open.value = true
  document.addEventListener('pointerdown', outside)
  await nextTick()
  menu.value?.children[active.value]?.focus({ preventScroll: true })
  menu.value?.scrollIntoView({ block: 'nearest' })
}
function choose(term) {
  keyword.value = term
  close(true)
}
function move(event) {
  const i = active.value, n = rows.value
  const next = {
    ArrowUp: i - 1, ArrowDown: i + 1, ArrowLeft: i - n, ArrowRight: i + n,
    Home: 0, End: props.topics.length - 1
  }[event.key]
  if (next === undefined) return
  event.preventDefault()
  if (props.topics[next]) {
    active.value = next
    menu.value.children[next].focus()
  }
}
</script>

<template>
  <div class="term-picker" @keydown.esc.stop="close(true)"
    @focusout="$event.relatedTarget && !$event.currentTarget.contains($event.relatedTarget) && close()">
    <span id="term-label">タイトルの検索語</span>
    <button ref="trigger" id="term-trigger" type="button" aria-haspopup="listbox"
      aria-labelledby="term-label term-trigger" :aria-expanded="open" :disabled="!topics.length"
      :aria-controls="open ? 'term-options' : undefined" :title="keyword"
      @click="open ? close() : show()" @keydown.down.prevent="show" @keydown.up.prevent="show">
      {{ label(keyword) }}
    </button>
    <div v-if="open" ref="menu" id="term-options" role="listbox" aria-labelledby="term-label"
      :style="{ gridTemplateRows: 'repeat(' + rows + ', auto)' }" @keydown="move">
      <button v-for="(t, i) in topics" :key="t" type="button" role="option" :title="t"
        :aria-selected="keyword === t" :tabindex="active === i ? 0 : -1" @click="choose(t)">
        {{ label(t) }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.term-picker { position:relative;display:grid;gap:4px;color:var(--muted);font-size:14px }
#term-trigger {
  display:flex;align-items:center;justify-content:space-between;gap:14px;min-width:218px;
  height:42px;padding:0 12px;font-size:15px;color:var(--vp-c-text-1);background:var(--vp-c-bg);
  border:1px solid var(--vp-c-divider);border-radius:8px
}
#term-trigger::after {
  content:"";width:7px;height:7px;transform:translateY(-2px) rotate(45deg);
  border:solid currentColor;border-width:0 1.5px 1.5px 0
}
#term-options {
  position:absolute;top:calc(100% + 6px);left:0;z-index:5;width:476px;
  display:grid;grid-auto-flow:column;grid-template-columns:repeat(2,minmax(0,1fr));
  background:var(--vp-c-bg);border:1px solid var(--vp-c-divider);border-radius:9px;
  box-shadow:var(--vp-shadow-2);padding:5px;column-gap:6px
}
#term-options button {
  text-align:left;min-height:36px;padding:7px 10px;line-height:1.4;
  border-radius:5px;color:var(--vp-c-text-1)
}
#term-options button:hover, #term-options button:focus-visible {
  background:var(--vp-c-bg-soft);outline-offset:-2px
}
#term-options button[aria-selected=true] {color:var(--vp-c-brand-1);font-weight:650}
#term-options button[aria-selected=true]::before {content:"✓ ";font-weight:700}
@media(max-width:900px) {
  .term-picker { width:100% }
  #term-trigger { min-width:0 }
  #term-options { max-width:100% }
}
@media(max-width:520px) {
  #term-options { padding:3px;column-gap:2px }
  #term-options button { padding:6px 4px;min-height:40px;font-size:13px }
}
</style>
