<script setup lang="ts">
import { computed } from 'vue'
import {
  auditScore,
  earned,
  numberedLines,
  rubric,
  type AuditItem,
} from './audit'
import Icon from './Icon.vue'
const props = defineProps<{ rows: AuditItem[]; text: string }>()
const lines = computed(() => numberedLines(props.text))
const score = computed(() => auditScore(props.rows))
const ordered = computed(() =>
  [...props.rows].sort((a, b) => earned(a) - earned(b)),
)
</script>
<template>
  <div class="auditReport">
    <div class="total" role="status">
      <strong>{{ score }}<small>/100</small></strong>
      <div>
        <b>{{
          score === 100
            ? 'Todos los criterios tienen respaldo'
            : 'Primero revisa ' + rubric[ordered[0].area - 1].name.toLowerCase()
        }}</b><span>{{ score / 5 }} de 20 criterios con evidencia</span>
      </div>
    </div>
    <p>
      La IA evalúa el texto. El resultado es orientativo y puede omitir
      información. El diseño del archivo y la decisión de un ATS quedan fuera de
      esta revisión.
    </p>
    <details class="how">
      <summary>Cómo se calcula el puntaje</summary>
      <p>
        Cada área tiene cuatro criterios. Cada criterio con una cita del CV suma
        5 puntos al total. También se comprueban las cifras y se buscan mejoras
        porcentuales explícitas en el texto. Abre las áreas para comprobar las
        citas y revisar lo que falta.
      </p>
    </details>
    <details
      class="area"
      v-for="(row, i) in ordered"
      :key="row.area"
      :open="i === 0"
    >
      <summary>
        <span>{{ rubric[row.area - 1].name }}</span><b
          >{{ earned(row) * 25 }}/100</b
        ><Icon name="chev" />
      </summary>
      <div class="bar">
        <div :style="{ width: earned(row) * 25 + '%' }"></div>
      </div>
      <p class="advice">{{ row.advice }}</p>
      <div class="criterion" v-for="(n, j) in row.lines" :key="j">
        <Icon :name="n ? 'check' : 'warn'" />
        <div>
          <b>{{ rubric[row.area - 1].checks[j] }}</b>
          <blockquote v-if="n">«{{ lines[n - 1] }}»</blockquote>
          <span v-else>Sin evidencia identificada</span>
        </div>
      </div>
    </details>
  </div>
</template>
<style scoped>
.total,
.area summary,
.criterion {
  display: flex;
  align-items: center;
  gap: 12px;
}
.total {
  margin: 18px 0;
}
.total strong {
  font-size: 36px;
  color: #5133be;
  letter-spacing: -1px;
}
.total small,
.total span {
  font-size: 13px;
  color: #625d7b;
  letter-spacing: 0;
}
.total span {
  display: block;
  margin-top: 5px;
}
.auditReport p,
.criterion {
  font-size: 14px;
  line-height: 1.55;
  color: #554f6b;
}
.how {
  font-size: 13px;
  color: #5639bc;
  margin: 14px 0;
}
summary {
  cursor: pointer;
  font-weight: 650;
}
.area {
  padding: 15px 0;
  border-top: 1px solid var(--border);
}
.area summary {
  font-size: 15px;
}
.area summary b {
  margin-left: auto;
  color: #5836c8;
  white-space: nowrap;
}
.area[open] summary svg {
  transform: rotate(180deg);
}
.bar {
  height: 5px;
  background: #eeeaf7;
  border-radius: 4px;
  margin: 10px 0 14px;
}
.bar div {
  background: var(--violet);
  height: 100%;
  border-radius: 4px;
}
.advice {
  background: #f2efff;
  padding: 12px;
  border-radius: 10px;
}
.criterion {
  align-items: flex-start;
  margin-top: 13px;
}
.criterion svg {
  color: #138161;
  margin-top: 2px;
}
.criterion:has(span) svg,
.criterion span {
  color: #925416;
}
.criterion span {
  display: block;
  font-size: 13px;
}
blockquote {
  font-size: 13px;
  color: #635f75;
  margin: 3px 0;
}
</style>
