<script setup lang="ts">
import {
  accents,
  templates,
  fonts,
  spacings,
  initialDesign,
  type Design,
} from './design'
import Icon from './Icon.vue'
const design = defineModel<Design>({ required: true })
defineProps<{ pages: number }>()
</script>
<template>
  <section class="panel">
    <h1>Diseño del CV</h1>
    <p>Personaliza tu documento sin cambiar el orden de lectura.</p>
    <fieldset>
      <legend>Plantilla</legend>
      <div class="cards">
        <button
          v-for="(label, key) in templates"
          :key="key"
          :aria-pressed="design.template === key"
          @click="design.template = key"
        >
          <span
            class="mini"
            :class="key"
            :style="{ '--accent': accents[design.accent] }"
            aria-hidden="true"
          >
            <b>Aa</b><i /><i /><i /><i /><i /><i />
          </span>
          {{ label }}
        </button>
      </div>
    </fieldset>
    <fieldset>
      <legend>Color de acento · {{ design.accent }}</legend>
      <div class="swatches">
        <button
          v-for="(hex, key) in accents"
          :key="hex"
          :title="key"
          :aria-label="key"
          :aria-pressed="design.accent === key"
          :style="{ background: hex }"
          @click="design.accent = key"
        >
          <Icon v-if="design.accent === key" name="tick" />
        </button>
      </div>
    </fieldset>
    <fieldset>
      <legend>Tipografía del texto</legend>
      <div class="choices">
        <button
          v-for="font in fonts"
          :key="font"
          :style="{ fontFamily: font + ', sans-serif' }"
          :aria-pressed="design.font === font"
          @click="design.font = font"
        >
          {{ font }}
        </button>
      </div>
    </fieldset>
    <fieldset>
      <legend>Espaciado</legend>
      <div class="choices">
        <button
          v-for="(label, key) in spacings"
          :key="key"
          :aria-pressed="design.spacing === key"
          @click="design.spacing = key"
        >
          {{ label }}
        </button>
      </div>
      <p class="help" role="status">
        {{
          pages < 2
            ? 'Tu CV ocupa 1 página.'
            : design.spacing === 'ajustado'
              ? `Tu CV ocupa ${pages} páginas. Para reducirlo, prueba la tipografía Calibri o resume los trabajos más antiguos.`
              : `Tu CV ocupa ${pages} páginas. Prueba «Ajustado» para acercarlo a una.`
        }}
      </p>
    </fieldset>
    <button class="link" @click="design = initialDesign()">
      Restablecer diseño
    </button>
  </section>
</template>
