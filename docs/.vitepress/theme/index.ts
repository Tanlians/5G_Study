import DefaultTheme from 'vitepress/theme'
import ProtocolDocs from './components/ProtocolDocs.vue'
import './custom.css'

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.component('ProtocolDocs', ProtocolDocs)
  }
}
