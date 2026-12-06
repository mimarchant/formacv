<script setup lang="ts">
import { accents, templates, fonts, initialDesign, type Design } from './design'
import Icon from './Icon.vue'
const design = defineModel<Design>({ required: true })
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
        <button :aria-pressed="!design.compact" @click="design.compact = false">
          Normal
        </button>
        <button :aria-pressed="design.compact" @click="design.compact = true">
          Compacto
        </button>
      </div>
    </fieldset>
    <button class="link" @click="design = initialDesign()">
      Restablecer diseño
    </button>
  </section>
</template>
