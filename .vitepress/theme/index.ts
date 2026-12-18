import { h } from 'vue'
import DefaultTheme from 'vitepress/theme'
import PageScroll from './components/PageScroll.vue'
import Bussei from './Bussei.vue'
import './brand.css'
import './accent.css'
import './labs.css'

export default {
  extends: DefaultTheme,
  Layout: () => h(DefaultTheme.Layout, null, {
      'layout-bottom': () => h(PageScroll),
      'layout-top': () => h(Bussei, {area:'top'}),
      'not-found': () => h(Bussei, {area:'404'}),
      'doc-before': () => h(Bussei, {area:'trail'}),
      'doc-after': () => h(Bussei, {area:'related'}),
      'page-bottom': () => h(Bussei, {area:'related'}),
  })
}
